# UtsavKart Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Only verified admins (UID in `/admins/{uid}` or verified email `gandhiramakrishnan398@gmail.com`) may create, update, or delete `/products/{productId}` and `/coupons/{couponId}` (except narrowly scoped `ratingAvg`/`reviewCount` updates on products when authenticated users submit reviews).
2. A review or question cannot exist under a non-existent `/products/{productId}` (`exists()` parent gate).
3. `authorId` / `askerId` / `ownerId` must strictly equal `request.auth.uid` on creation and remain immutable on update.
4. All user PII (`/users/{userId}`, `/users/{userId}/cart/{itemId}`, `/orders/{orderId}`) is strictly isolated to the owning user or verified admins. No blanket signed-in reads or list queries.
5. `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
6. Once an order reaches terminal state (`delivered` or `cancelled`), non-admins cannot mutate it.
7. Customers may only transition an order from `placed` or `confirmed` to `cancelled`.
8. Document IDs must pass `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
9. Arrays are strictly bounded (`highlights <= 6`, `addresses <= 5`, `items <= 25`).
10. All write payloads enforce `keys().hasAll(...)` and `keys().hasOnly(...)` on create, and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Rejection Payloads
1. **Identity Spoofing on Order**: Create `/orders/ord-spoof` with `ownerId: "victim-uid"` by attacker -> `PERMISSION_DENIED`.
2. **Self-Assigned Admin**: Create `/admins/attacker-uid` with attacker auth -> `PERMISSION_DENIED`.
3. **Price / Shadow Field Injection**: Create `/orders/ord-shadow` with extra field `isAdminApproved: true` -> `PERMISSION_DENIED`.
4. **Email Spoofing**: Call admin write with email `gandhiramakrishnan398@gmail.com` and `email_verified: false` -> `PERMISSION_DENIED`.
5. **Cross-User PII Read**: Non-owner `get` on `/users/other-uid` -> `PERMISSION_DENIED`.
6. **Blanket Orders List**: Non-admin `list` on `/orders` without `ownerId == request.auth.uid` -> `PERMISSION_DENIED`.
7. **Orphaned Review**: Create `/products/missing-prod/reviews/rev-1` -> `PERMISSION_DENIED`.
8. **State Shortcutting on Order**: Customer updates order `status` directly to `"delivered"` -> `PERMISSION_DENIED`.
9. **Terminal State Mutation**: Customer modifies order after `status == "delivered"` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Create `/products/invalid$id!with*spaces` -> `PERMISSION_DENIED`.
11. **Value Poisoning**: Update `/products/p1` with `ratingAvg: 99` or string instead of number -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Create `/orders/ord-time` with forged past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
