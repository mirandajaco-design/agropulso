# AgroPulso — Security Rules Specification

## 1. Data Invariants
1. All user workspaces live strictly under `/users/{userId}` and require verified Google authentication (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`).
2. PII (`email`, `displayName`, `photoURL`) is strictly private to the owner (`get` only by `userId == request.auth.uid`, never `list` across `/users`).
3. Subcollections `/users/{userId}/marketList/{productId}` and `/users/{userId}/favoriteRecipes/{recipeId}` require both owner verification and parent `/users/{userId}` document existence (`exists(...)` Master Gate).
4. Document IDs (`userId`, `productId`, `recipeId`) must satisfy `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
5. `uid` and `createdAt` are immutable once created (`incoming().uid == existing().uid && incoming().createdAt == existing().createdAt`).
6. Server timestamps (`request.time`) are enforced on `createdAt` (create) and `updatedAt` (create/update).

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read on `/users/uid1` -> `PERMISSION_DENIED`.
2. Cross-user read on `/users/uid2` while signed in as `uid1` -> `PERMISSION_DENIED`.
3. Unverified email write (`email_verified: false`) on `/users/uid1` -> `PERMISSION_DENIED`.
4. List query on `/users` collection -> `PERMISSION_DENIED`.
5. Identity spoofing (`uid: "otherUser"` inside `/users/uid1`) -> `PERMISSION_DENIED`.
6. Shadow field injection (`isAdmin: true` on `/users/uid1`) -> `PERMISSION_DENIED`.
7. Client-forged `createdAt` timestamp on create -> `PERMISSION_DENIED`.
8. Oversized string resource poisoning (`displayName` > 120 chars) -> `PERMISSION_DENIED`.
9. Malicious path ID (`recipeId` > 128 chars or containing `$` / spaces) -> `PERMISSION_DENIED`.
10. Invalid `sector` enum (`sector: "superadmin"`) -> `PERMISSION_DENIED`.
11. Orphaned subcollection write under `/users/uid1/marketList/papa` before `/users/uid1` exists -> `PERMISSION_DENIED`.
12. Immutable `uid` or `createdAt` mutation during `update` -> `PERMISSION_DENIED`.
