# Security Specification — StockFlow Retail Inventory

## 1. Data Invariants
1. **Store Ownership & Membership**: No product or stock transaction can exist without a parent `/stores/{storeId}` document, and every read/write inside `/stores/{storeId}` requires the caller to be an active member (`status == 'active'`) in `/stores/{storeId}/members/{uid}` or the bootstrapped store admin (`69319100021@intrachai.ac.th` with `email_verified == true` on `main-store`).
2. **No Self-Assigned Privileges**: A regular user requesting membership on an existing store can only create their `/members/{uid}` document with `role == 'staff'` and `status == 'pending'`. Only an existing store `owner`/`admin` (or bootstrapped admin) can activate members or promote roles.
3. **PII Isolation**: User email addresses are stored exclusively in `/users/{userId}`, readable/writable only by the owner (`request.auth.uid == userId`) or the bootstrapped admin. Store member documents contain zero PII.
4. **Atomic Stock & Audit Trail Integrity**: Every `StockTransaction` creation MUST occur atomically alongside a matching `Product` write (`getAfter(...product).data.quantity == incoming().newQty` and `updatedAt == request.time`). Stock quantities cannot become negative (`quantity >= 0`).
5. **Immutable Audit History**: Documents in `/stores/{storeId}/transactions/{transactionId}` cannot be updated or deleted once created.
6. **Strict Timestamp & Key Boundaries**: All `createdAt`/`updatedAt` timestamps must equal `request.time`. All document keys are strictly enforced via `hasAll` and `hasOnly`, and every string has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Product Create**: `{ ..., "isVerified": true }` -> **REJECT** (`hasOnly` rejects extra key).
2. **Self-Promotion on Member Create**: User creates `/stores/main-store/members/{uid}` with `{ "role": "admin", "status": "active" }` -> **REJECT** (non-owner/non-admin restricted to `role == 'staff' && status == 'pending'`).
3. **PII Scraping on `/users`**: Non-admin signed-in user reads `/users/{otherUid}` -> **REJECT** (`isOwner` or `isBootstrappedAdmin` only).
4. **Unverified Email Spoofing**: Token has `email == '69319100021@intrachai.ac.th'` but `email_verified == false` -> **REJECT** (`email_verified == true` required).
5. **Negative Stock Manipulation**: Product update sets `quantity: -5` -> **REJECT** (`quantity >= 0`).
6. **Forged Transaction Without Product Update**: Creating `/transactions/{txId}` standalone without updating `/products/{productId}` in the same atomic commit -> **REJECT** (`getAfter` verifies `quantity == newQty` and `updatedAt == request.time`).
7. **Transaction Tampering**: Staff or admin attempts `update` or `delete` on `/transactions/{txId}` -> **REJECT** (`allow update, delete: if false`).
8. **ID Poisoning**: Creating a product at `/products/../../invalid$id` or 500-char ID -> **REJECT** (`isValidId` regex + max 128 chars).
9. **Staff Unauthorized Metadata/Price Edit**: Staff (`role == 'staff'`) attempts to update `sellPrice` or `name` on `/products/{productId}` -> **REJECT** (`affectedKeys().hasOnly(['quantity', 'updatedBy', 'updatedAt'])`).
10. **Immutable Field Overwrite**: Admin updates `createdAt` or `createdBy` or `storeId` on a product -> **REJECT** (`incoming().createdAt == existing().createdAt`, etc.).
11. **Backdated Timestamp Attack**: Client sends `createdAt: Timestamp(2020-01-01)` -> **REJECT** (`incoming().createdAt == request.time`).
12. **Blanket List Query Scraping**: Non-member runs `getDocs(collection(db, 'stores/main-store/products'))` -> **REJECT** (`allow list` verifies `isActiveStoreMember(storeId)` and `resource.data.storeId == storeId`).
