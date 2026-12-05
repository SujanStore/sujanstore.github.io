# Security Specification — New Sujan Store Firestore Rules

## 1. Data Invariants
1. **Default Deny**: Every unmatched path in Firestore is denied for read and write.
2. **Verified Identity Required**: Every read and write on user profiles and purchase orders requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **PII Isolation**: `/users/{userId}` stores email, phone, and address. Reads and writes are strictly restricted to `userId == request.auth.uid`. Blanket `list` on `/users` is forbidden.
4. **Master Gate on Orders**: `/users/{userId}/orders/{orderId}` can only be created or updated when the parent `/users/{userId}` document exists (`exists(...)`) and `userId == request.auth.uid` (or store admin for status management).
5. **Immutable Identity & Timestamps**: `uid`, `userId`, `orderId`, and `createdAt` can never be mutated after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
6. **Terminal State Locking**: Once an order reaches `delivered` or `cancelled`, non-admin clients can never modify it. Customers may only transition their own `pending` order to `cancelled`.
7. **Strict Key & Size Enforcement**: All documents enforce `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, `isValidId()` on single-doc IDs, bounded array sizes (`savedCodes <= 200`, `items 1..50`), and `.size()` checks on every string.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unverified Email Write**: Authenticated user with `email_verified: false` creating `/users/{uid}`.
2. **Cross-User PII Read**: User A calling `get` on `/users/userB`.
3. **User Directory Scraping**: Any non-admin user calling `list` on `/users`.
4. **Shadow Field Injection on Profile**: User creating `/users/{uid}` with ghost field `isAdmin: true` or `role: "admin"`.
5. **ID Poisoning**: Creating `/users/{uid}/orders/bad$id..1234...` (invalid characters or > 128 chars).
6. **Orphaned Order Creation**: Creating `/users/{uid}/orders/SS-1204-1111` when parent `/users/{uid}` does not exist.
7. **Identity Spoofing on Order**: User A creating an order under `/users/userA/orders/SS-1204-2222` with `userId: "userB"`.
8. **Status Shortcutting on Create**: Customer creating a new order with `status: "delivered"` instead of `"pending"`.
9. **Client Timestamp Forgery**: Creating an order with a backdated `createdAt` not equal to `request.time`.
10. **Terminal State Resurrection**: Customer updating a `"cancelled"` or `"delivered"` order back to `"pending"`.
11. **Value Poisoning on Update**: Customer cancelling an order while mutating `totalNpr: 0` or setting `status: 12345`.
12. **Privilege Escalation**: Any user attempting to write `/admins/{uid}` to grant themselves admin privileges.
