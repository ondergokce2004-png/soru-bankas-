# Security Specification — 7. Sınıf LGS Dijital Soru Bankası

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched under `/databases/{database}/documents` denies both read and write.
2. **Verified Identity**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Owner-Only Question Management**: A teacher can update or delete a question ONLY when `existing().ownerId == request.auth.uid` (or the caller is an admin).
4. **Public vs Private Questions**: `allow list` and `allow get` on `/questions/{questionId}` strictly evaluate `resource.data.visibility == 'public' || resource.data.ownerId == request.auth.uid || isAdmin()`.
5. **PII Isolation**: User email addresses are isolated in `/users/{userId}/private/info` readable only by the owner or an admin.
6. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
7. **Admin Escalation Prevention**: Users cannot write to `/admins/{adminUid}` unless they already pass `isAdmin()`, and cannot set elevated roles in `/users/{userId}`.
8. **Strict Boundaries & No Shadow Fields**: Every string, ID, and array enforces explicit `.size()` limits, and `create` requires `hasAll` + `hasOnly` while `update` enforces `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Question Create**: Adding `isVerified: true` alongside valid fields -> `PERMISSION_DENIED`.
2. **Owner Spoofing on Question Create**: Setting `ownerId` to another teacher's UID -> `PERMISSION_DENIED`.
3. **ID Poisoning**: Creating `/questions/` with a 200-char or symbol-containing ID -> `PERMISSION_DENIED`.
4. **Cross-Teacher Question Update**: Teacher B updating Teacher A's question -> `PERMISSION_DENIED`.
5. **Cross-Teacher Question Delete**: Teacher B deleting Teacher A's question -> `PERMISSION_DENIED`.
6. **Unverified Admin Email Spoof**: Caller claims `ondergokce2004@gmail.com` with `email_verified: false` -> `PERMISSION_DENIED`.
7. **Self-Admin Promotion**: Regular user writing `/admins/{ownUid}` -> `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Setting `createdAt` to a client-supplied past timestamp -> `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: Changing `difficulty` to `"impossible"` or a 1MB string -> `PERMISSION_DENIED`.
10. **PII Read Leak**: Non-owner reading `/users/{otherUid}/private/info` -> `PERMISSION_DENIED`.
11. **Unbounded Test Question Array**: Creating a test with `questionIds.size() == 51` -> `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Listing private questions belonging to another teacher -> `PERMISSION_DENIED`.
