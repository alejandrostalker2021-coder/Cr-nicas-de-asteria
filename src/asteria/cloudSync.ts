import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { RACES } from './data';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { HeroProfileSave } from './save';

export interface CloudHeroRecord {
  id: string;
  ownerId: string;
  name: string;
  race: string;
  baseClass: string;
  cls: string;
  specialized: boolean;
  lockedBranch: number;
  branch: number;
  zoneId: string;
  level: number;
  xp: number;
  gold: number;
  skillPoints: number;
  defeatedCount: number;
  bagsCollected: number;
  bossDefeatedCount: number;
  discoveredZones: string[];
}

export interface FactionLeaderboardEntry {
  id: string;
  heroName: string;
  race: string;
  cls: string;
  faction: string;
  level: number;
  defeatedCount: number;
  bossDefeatedCount: number;
  warPoints: number;
}

const VALID_FACTIONS = new Set([
  'Alianza del Alba',
  'Pacto de Ceniza',
  'Círculo del Velo',
  'Forja del Juramento',
]);

function sanitizeId(raw: string, maxLen: number): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, maxLen);
  return cleaned || 'hero_1';
}

function sanitizeText(raw: string, maxLen: number, fallback: string): string {
  const cleaned = raw.trim().slice(0, maxLen);
  return cleaned || fallback;
}

function getFactionName(race: HeroProfileSave['race']): string {
  const fac = RACES[race]?.faction ?? 'Alianza del Alba';
  return VALID_FACTIONS.has(fac) ? fac : 'Alianza del Alba';
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutCloud(): Promise<void> {
  await signOut(auth);
}

export async function ensureCloudAccount(user: User, activeHero: HeroProfileSave): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const activeHeroId = sanitizeId(activeHero.id, 64);
  const displayName = sanitizeText(user.displayName || activeHero.name, 48, 'Aventurero');
  const faction = getFactionName(activeHero.race);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName,
        activeHeroId,
        faction,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        activeHeroId,
        faction,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, snapSafeOp(error), path);
  }
}

function snapSafeOp(error: unknown): OperationType {
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  return msg.includes('not found') ? OperationType.CREATE : OperationType.WRITE;
}

export async function saveHeroToCloud(user: User, hero: HeroProfileSave): Promise<void> {
  await ensureCloudAccount(user, hero);
  const heroId = sanitizeId(hero.id, 64);
  const path = `users/${user.uid}/heroes/${heroId}`;
  const ref = doc(db, 'users', user.uid, 'heroes', heroId);

  const zones = Array.from(new Set(hero.discoveredZones.map((z) => sanitizeId(z, 40)))).slice(0, 24);
  if (zones.length === 0) zones.push('valdoria_pueblo');

  const common = {
    name: sanitizeText(hero.name, 32, 'Héroe'),
    cls: sanitizeText(hero.cls, 40, 'Guerrero'),
    specialized: Boolean(hero.specialized),
    lockedBranch: hero.lockedBranch === null ? -1 : clamp(hero.lockedBranch, 0, 2),
    branch: clamp(hero.branch, 0, 2),
    zoneId: sanitizeId(hero.zoneId, 40),
    level: clamp(hero.level, 1, 80),
    xp: clamp(hero.xp, 0, 10000000),
    gold: clamp(hero.gold, 0, 100000000),
    skillPoints: clamp(hero.skillPoints, 0, 200),
    defeatedCount: clamp(hero.defeatedCount, 0, 1000000),
    bagsCollected: clamp(hero.bagsCollected, 0, 1000000),
    bossDefeatedCount: clamp(hero.bossDefeatedNames?.length ?? 0, 0, 100000),
    discoveredZones: zones,
  };

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        race: hero.race,
        baseClass: hero.baseClass,
        ...common,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      const locked =
        typeof existingData.lockedBranch === 'number' && existingData.lockedBranch >= 0
          ? existingData.lockedBranch
          : common.lockedBranch;
      await updateDoc(ref, {
        ...common,
        lockedBranch: locked,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadHeroesFromCloud(user: User): Promise<CloudHeroRecord[]> {
  const path = `users/${user.uid}/heroes`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'heroes'),
      where('ownerId', '==', user.uid),
      limit(12),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CloudHeroRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncFactionScore(user: User, hero: HeroProfileSave): Promise<void> {
  const path = `faction_scores/${user.uid}`;
  const ref = doc(db, 'faction_scores', user.uid);
  const bossCount = clamp(hero.bossDefeatedNames?.length ?? 0, 0, 100000);
  const defeated = clamp(hero.defeatedCount, 0, 1000000);
  const level = clamp(hero.level, 1, 80);
  const warPoints = clamp(level * 25 + defeated * 10 + bossCount * 150, 0, 50000000);

  const payload = {
    heroName: sanitizeText(hero.name, 32, 'Héroe'),
    race: hero.race,
    cls: sanitizeText(hero.cls, 40, 'Guerrero'),
    faction: getFactionName(hero.race),
    level,
    defeatedCount: defeated,
    bossDefeatedCount: bossCount,
    warPoints,
  };

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        ...payload,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchLeaderboard(maxDocs = 20): Promise<FactionLeaderboardEntry[]> {
  const path = 'faction_scores';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(maxDocs),
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        heroName: String(data.heroName ?? 'Héroe'),
        race: String(data.race ?? 'human'),
        cls: String(data.cls ?? 'Guerrero'),
        faction: String(data.faction ?? 'Alianza del Alba'),
        level: Number(data.level ?? 1),
        defeatedCount: Number(data.defeatedCount ?? 0),
        bossDefeatedCount: Number(data.bossDefeatedCount ?? 0),
        warPoints: Number(data.warPoints ?? 0),
      };
    });
    rows.sort((a, b) => b.warPoints - a.warPoints);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
