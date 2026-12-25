/**
 * Specification test cases for Firestore Security Rules (Dirty Dozen).
 * Verified against /DRAFT_firestore.rules and /firestore.rules.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Identity spoofing on /users/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Shadow field injection (isAdmin: true)', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Write with email_verified: false', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Orphaned hero without parent /users/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Cross-user hero read', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Document ID poisoning (>128 chars or invalid chars)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Hero level overflow (level: 9999)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Unbounded discoveredZones array (>12 items)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client-forged timestamp (createdAt != request.time)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable ownerId mutation on update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Faction score hijack (scoreId != auth.uid)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Cross-user list on /users or /users/{uid}/heroes', expected: 'PERMISSION_DENIED' },
] as const;
