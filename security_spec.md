# Security Spec — Crónicas de Asteria (Firestore)

## 1. Data Invariants
1. A `/users/{userId}` document can ONLY be read, created, or updated by its authenticated verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`). No PII (email, phone, address) is stored in Firestore.
2. A `/users/{userId}/heroes/{heroId}` document requires its parent `/users/{userId}` document to exist, belongs strictly to `userId`, caps `level` to `1..80`, caps `discoveredZones` array size to `<= 12`, and forbids immutable field mutation (`ownerId`, `createdAt`).
3. A `/faction_scores/{scoreId}` document requires `scoreId == request.auth.uid`, `isPublic == true` for public reads/lists by signed-in users, and strictly validates all fields and server timestamps (`request.time`).
4. Shadow/ghost fields are strictly rejected via `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `diff().affectedKeys().hasOnly(...)` on `update`.
5. Document IDs are hardened against poisoning via `^[a-zA-Z0-9_\-]+$` and length `<= 128`.

## 2. The "Dirty Dozen" Attack Payloads (All MUST return `PERMISSION_DENIED`)
1. **Identity Spoofing on User Create**: Write `/users/alice` as `bob` with `ownerId: "alice"`.
2. **Shadow Field Injection on User**: Create `/users/alice` adding `"isAdmin": true`.
3. **Unverified Email Write**: Write `/users/alice` with `email_verified: false`.
4. **Orphaned Hero Create**: Create `/users/alice/heroes/h1` before parent `/users/alice` exists.
5. **Cross-User Hero Read**: Read `/users/alice/heroes/h1` as `bob`.
6. **ID Poisoning**: Create `/users/alice/heroes/<150-char junk or $%#>` .
7. **Level Overflow / Value Poisoning**: Update `/users/alice/heroes/h1` with `level: 9999`.
8. **Unbounded Array Attack**: Update `/users/alice/heroes/h1` with `discoveredZones` of 15 items.
9. **Immutable Timestamp Forgery**: Create `/users/alice/heroes/h1` with a client timestamp instead of `request.time`.
10. **Immutable Owner Swap**: Update `/users/alice/heroes/h1` setting `ownerId: "bob"`.
11. **Faction Score Hijack**: Write `/faction_scores/alice` as `bob`.
12. **Blanket Unscoped List**: Attempt `list` on `/users` or `/users/alice/heroes` as `bob`.
