export interface RemotePlayer {
  clientId: string;
  name: string;
  race: string;
  cls: string;
  faction: string;
  level: number;
  zoneId: string;
  x: number;
  z: number;
  yaw: number;
  updatedAt: number;
}

export interface LiveChatMessage {
  id: string;
  channel: 'zone' | 'global';
  zoneId: string;
  sender: string;
  faction: string;
  text: string;
  ts: number;
}

export interface WorldBossState {
  name: string;
  zoneId: string;
  hp: number;
  maxHp: number;
  respawnAt: number;
  lastHitBy: string;
}

export interface MultiplayerSnapshot {
  connected: boolean;
  clientId: string | null;
  playersOnline: number;
  zonePlayers: RemotePlayer[];
  chatMessages: LiveChatMessage[];
  worldBoss: WorldBossState;
  liveFactionHits: Record<string, number>;
  lastWorldEvent: string | null;
}

export type PlayerSyncPayload = {
  name: string;
  race: string;
  cls: string;
  faction: string;
  level: number;
  zoneId: string;
  x: number;
  z: number;
  yaw: number;
};

export class AsteriaMultiplayerClient {
  private ws: WebSocket | null = null;
  private closedByUser = false;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;
  private lastJoinPayload: PlayerSyncPayload | null = null;
  private lastSendAt = 0;
  private remoteMap = new Map<string, RemotePlayer>();
  private chatIds = new Set<string>();
  private state: MultiplayerSnapshot = {
    connected: false,
    clientId: null,
    playersOnline: 1,
    zonePlayers: [],
    chatMessages: [],
    worldBoss: {
      name: 'Dragón de Asteria',
      zoneId: 'herida_astral',
      hp: 12000,
      maxHp: 12000,
      respawnAt: 0,
      lastHitBy: '',
    },
    liveFactionHits: {},
    lastWorldEvent: null,
  };
  private listeners = new Set<(snap: MultiplayerSnapshot) => void>();

  constructor() {
    this.connect();
  }

  subscribe(fn: (snap: MultiplayerSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => {
      this.listeners.delete(fn);
    };
  }

  getSnapshot(): MultiplayerSnapshot {
    return this.state;
  }

  private emit() {
    const next: MultiplayerSnapshot = {
      ...this.state,
      zonePlayers: Array.from(this.remoteMap.values()),
    };
    this.state = next;
    for (const fn of this.listeners) fn(next);
  }

  private connect() {
    if (this.closedByUser) return;
    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.reconnectAttempt = 0;
        this.state.connected = true;
        if (this.lastJoinPayload) {
          this.sendRaw({ type: 'player:join', ...this.lastJoinPayload });
        }
        this.emit();
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = String(msg.type ?? '');

        if (type === 'init') {
          this.state.clientId = String(msg.clientId ?? '');
          if (typeof msg.playersOnline === 'number') this.state.playersOnline = msg.playersOnline;
          if (msg.worldBoss) this.state.worldBoss = msg.worldBoss as WorldBossState;
          if (msg.liveFactionHits) this.state.liveFactionHits = msg.liveFactionHits as Record<string, number>;
          if (Array.isArray(msg.chatHistory)) {
            for (const entry of msg.chatHistory as LiveChatMessage[]) {
              if (entry?.id && !this.chatIds.has(entry.id)) {
                this.chatIds.add(entry.id);
                this.state.chatMessages.push(entry);
              }
            }
            this.state.chatMessages = this.state.chatMessages.slice(-60);
          }
          this.emit();
          return;
        }

        if (type === 'room:state') {
          this.remoteMap.clear();
          const list = Array.isArray(msg.players) ? (msg.players as RemotePlayer[]) : [];
          for (const p of list) {
            if (p?.clientId && p.clientId !== this.state.clientId) {
              this.remoteMap.set(p.clientId, p);
            }
          }
          if (typeof msg.playersOnline === 'number') this.state.playersOnline = msg.playersOnline;
          if (msg.worldBoss) this.state.worldBoss = msg.worldBoss as WorldBossState;
          this.emit();
          return;
        }

        if (type === 'player:joined' || type === 'player:moved') {
          const p = msg.player as RemotePlayer | undefined;
          if (p?.clientId && p.clientId !== this.state.clientId) {
            this.remoteMap.set(p.clientId, p);
            this.emit();
          }
          return;
        }

        if (type === 'player:leave') {
          const cid = String(msg.clientId ?? '');
          if (this.remoteMap.delete(cid)) {
            this.emit();
          }
          return;
        }

        if (type === 'world:online') {
          if (typeof msg.playersOnline === 'number') {
            this.state.playersOnline = msg.playersOnline;
            this.emit();
          }
          return;
        }

        if (type === 'world:boss_update') {
          if (msg.worldBoss) this.state.worldBoss = msg.worldBoss as WorldBossState;
          if (msg.liveFactionHits) this.state.liveFactionHits = msg.liveFactionHits as Record<string, number>;
          this.emit();
          return;
        }

        if (type === 'world:event') {
          this.state.lastWorldEvent = String(msg.text ?? '');
          this.emit();
          return;
        }

        if (type === 'chat:message') {
          const entry = msg.entry as LiveChatMessage | undefined;
          if (entry?.id && !this.chatIds.has(entry.id)) {
            this.chatIds.add(entry.id);
            this.state.chatMessages = [...this.state.chatMessages.slice(-59), entry];
            this.emit();
          }
        }
      };

      ws.onclose = () => {
        this.state.connected = false;
        this.emit();
        if (!this.closedByUser && this.reconnectAttempt < 8) {
          const delay = Math.min(15000, 1500 * Math.pow(1.6, this.reconnectAttempt++));
          this.reconnectTimer = window.setTimeout(() => this.connect(), delay);
        }
      };

      ws.onerror = () => {
        // Error handled by onclose reconnect flow
      };
    } catch {
      this.state.connected = false;
      this.emit();
    }
  }

  private sendRaw(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  joinOrSync(payload: PlayerSyncPayload, force = false) {
    const prevZone = this.lastJoinPayload?.zoneId;
    this.lastJoinPayload = payload;
    const now = Date.now();
    if (!force && prevZone === payload.zoneId && now - this.lastSendAt < 200) return;
    this.lastSendAt = now;
    this.sendRaw({
      type: force || prevZone !== payload.zoneId ? 'player:join' : 'player:update',
      ...payload,
    });
  }

  sendChat(text: string, channel: 'zone' | 'global' = 'global') {
    const trimmed = text.trim().slice(0, 220);
    if (!trimmed) return;
    this.sendRaw({ type: 'chat:send', text: trimmed, channel });
  }

  reportWorldBossDamage(damage: number) {
    this.sendRaw({ type: 'world:boss_damage', damage: Math.max(1, Math.min(250, Math.round(damage))) });
  }

  dispose() {
    this.closedByUser = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
