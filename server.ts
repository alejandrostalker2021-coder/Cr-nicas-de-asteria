import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

type PlayerPresence = {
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
};

type ChatEntry = {
  id: string;
  channel: 'zone' | 'global';
  zoneId: string;
  sender: string;
  faction: string;
  text: string;
  ts: number;
};

type ConnectedClient = {
  ws: WebSocket;
  presence: PlayerPresence | null;
};

const clients = new Map<string, ConnectedClient>();
const chatHistory: ChatEntry[] = [];
const MAX_CHAT_HISTORY = 60;

// Estado autoritativo del Jefe Mundial en Herida Astral (Dragón de Asteria)
const WORLD_BOSS_MAX_HP = 12000;
let worldBossHp = WORLD_BOSS_MAX_HP;
let worldBossRespawnAt = 0;
let lastBossHitBy = '';

// Contador autoritativo en memoria de aportes de guerra en esta sesión del servidor
const liveFactionHits = new Map<string, number>([
  ['Alianza del Alba', 0],
  ['Pacto de Ceniza', 0],
  ['Círculo del Velo', 0],
  ['Forja del Juramento', 0],
]);

function safeStr(val: unknown, max: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, max);
}

function safeNum(val: unknown, min: number, max: number, fallback = 0): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function broadcastAll(payload: Record<string, unknown>) {
  const msg = JSON.stringify(payload);
  for (const c of clients.values()) {
    if (c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(msg);
    }
  }
}

function broadcastZone(zoneId: string, payload: Record<string, unknown>, excludeId?: string) {
  const msg = JSON.stringify(payload);
  for (const [cid, c] of clients.entries()) {
    if (cid === excludeId) continue;
    if (c.ws.readyState === WebSocket.OPEN && c.presence?.zoneId === zoneId) {
      c.ws.send(msg);
    }
  }
}

function getBossPayload() {
  if (worldBossHp <= 0 && Date.now() >= worldBossRespawnAt) {
    worldBossHp = WORLD_BOSS_MAX_HP;
    lastBossHitBy = '';
  }
  return {
    name: 'Dragón de Asteria',
    zoneId: 'herida_astral',
    hp: Math.max(0, worldBossHp),
    maxHp: WORLD_BOSS_MAX_HP,
    respawnAt: worldBossRespawnAt,
    lastHitBy: lastBossHitBy,
  };
}

function buildFactionMap(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of liveFactionHits.entries()) {
    out[k] = v;
  }
  return out;
}

function getZonePlayers(zoneId: string, excludeId?: string): PlayerPresence[] {
  const list: PlayerPresence[] = [];
  for (const [cid, c] of clients.entries()) {
    if (cid === excludeId) continue;
    if (c.presence && c.presence.zoneId === zoneId) {
      list.push(c.presence);
    }
  }
  return list;
}

function makeClientId(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, playersOnline: clients.size });
  });

  app.get('/api/world/status', (_req, res) => {
    const countsByZone: Record<string, number> = {};
    for (const c of clients.values()) {
      if (c.presence) {
        countsByZone[c.presence.zoneId] = (countsByZone[c.presence.zoneId] ?? 0) + 1;
      }
    }
    res.json({
      playersOnline: clients.size,
      countsByZone,
      worldBoss: getBossPayload(),
      liveFactionHits: buildFactionMap(),
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const clientId = makeClientId();
    clients.set(clientId, { ws, presence: null });

    ws.send(
      JSON.stringify({
        type: 'init',
        clientId,
        worldBoss: getBossPayload(),
        liveFactionHits: buildFactionMap(),
        playersOnline: clients.size,
        chatHistory: chatHistory.slice(-30),
      }),
    );

    ws.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const client = clients.get(clientId);
      if (!client) return;
      const msgType = typeof data.type === 'string' ? data.type : '';

      if (msgType === 'player:join' || msgType === 'player:update') {
        const prevZone = client.presence?.zoneId;
        const zoneId = safeStr(data.zoneId, 40, 'valdoria_pueblo');
        const next: PlayerPresence = {
          clientId,
          name: safeStr(data.name, 32, 'Aventurero'),
          race: safeStr(data.race, 16, 'human'),
          cls: safeStr(data.cls, 40, 'Guerrero'),
          faction: safeStr(data.faction, 32, 'Alianza del Alba'),
          level: Math.round(safeNum(data.level, 1, 80, 1)),
          zoneId,
          x: safeNum(data.x, -120, 120, 0),
          z: safeNum(data.z, -120, 120, 0),
          yaw: safeNum(data.yaw, -Math.PI * 4, Math.PI * 4, 0),
          updatedAt: Date.now(),
        };
        client.presence = next;

        if (prevZone && prevZone !== zoneId) {
          broadcastZone(prevZone, { type: 'player:leave', clientId }, clientId);
        }

        if (msgType === 'player:join' || prevZone !== zoneId) {
          ws.send(
            JSON.stringify({
              type: 'room:state',
              zoneId,
              players: getZonePlayers(zoneId, clientId),
              playersOnline: clients.size,
              worldBoss: getBossPayload(),
            }),
          );
          broadcastZone(zoneId, { type: 'player:joined', player: next }, clientId);
          broadcastAll({ type: 'world:online', playersOnline: clients.size });
        } else {
          broadcastZone(zoneId, { type: 'player:moved', player: next }, clientId);
        }
        return;
      }

      if (msgType === 'chat:send') {
        const text = safeStr(data.text, 220, '');
        if (!text || !client.presence) return;
        const channel = data.channel === 'zone' ? 'zone' : 'global';
        const entry: ChatEntry = {
          id: `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          channel,
          zoneId: client.presence.zoneId,
          sender: client.presence.name,
          faction: client.presence.faction,
          text,
          ts: Date.now(),
        };
        chatHistory.push(entry);
        if (chatHistory.length > MAX_CHAT_HISTORY) {
          chatHistory.splice(0, chatHistory.length - MAX_CHAT_HISTORY);
        }
        if (channel === 'zone') {
          broadcastZone(entry.zoneId, { type: 'chat:message', entry });
        } else {
          broadcastAll({ type: 'chat:message', entry });
        }
        return;
      }

      if (msgType === 'world:boss_damage') {
        if (!client.presence) return;
        // Reaparición si el cooldown terminó
        if (worldBossHp <= 0 && Date.now() >= worldBossRespawnAt) {
          worldBossHp = WORLD_BOSS_MAX_HP;
        }
        if (worldBossHp <= 0) return;
        const dmg = Math.round(safeNum(data.damage, 1, 250, 25));
        worldBossHp = Math.max(0, worldBossHp - dmg);
        lastBossHitBy = client.presence.name;
        const fac = client.presence.faction;
        if (liveFactionHits.has(fac)) {
          liveFactionHits.set(fac, (liveFactionHits.get(fac) ?? 0) + dmg);
        }
        if (worldBossHp === 0) {
          worldBossRespawnAt = Date.now() + 90_000;
          broadcastAll({
            type: 'world:event',
            text: `¡${client.presence.name} (${fac}) ha dado el golpe final al Dragón de Asteria!`,
            ts: Date.now(),
          });
        }
        broadcastAll({
          type: 'world:boss_update',
          worldBoss: getBossPayload(),
          liveFactionHits: buildFactionMap(),
        });
      }
    });

    ws.on('close', () => {
      const existing = clients.get(clientId);
      clients.delete(clientId);
      if (existing?.presence) {
        broadcastZone(existing.presence.zoneId, { type: 'player:leave', clientId }, clientId);
      }
      broadcastAll({ type: 'world:online', playersOnline: clients.size });
    });
  });

  // Respawn checker for the world boss so clients receive live reset
  setInterval(() => {
    if (worldBossHp <= 0 && worldBossRespawnAt > 0 && Date.now() >= worldBossRespawnAt) {
      worldBossHp = WORLD_BOSS_MAX_HP;
      worldBossRespawnAt = 0;
      lastBossHitBy = '';
      broadcastAll({
        type: 'world:boss_update',
        worldBoss: getBossPayload(),
        liveFactionHits: buildFactionMap(),
      });
      broadcastAll({
        type: 'world:event',
        text: 'El Dragón de Asteria ha reaparecido en la Herida Astral.',
        ts: Date.now(),
      });
    }
  }, 5000);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Asteria MMORPG server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Asteria server:', err);
  process.exit(1);
});
