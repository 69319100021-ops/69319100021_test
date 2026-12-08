/**
 * Security Rule Verification Scenarios (Dirty Dozen)
 * Run against Firebase Rules Unit Testing / Emulator when configured.
 */
export const dirtyDozenSecurityCases = [
  {
    name: '1. Shadow field injection on product create',
    path: 'stores/main-store/products/prod_test_1',
    payload: { isVerified: true, name: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Self-promotion to admin on member create',
    path: 'stores/main-store/members/user_attacker',
    payload: { uid: 'user_attacker', storeId: 'main-store', role: 'admin', status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. PII scraping on /users/{otherUid}',
    path: 'users/other_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Unverified email spoofing as bootstrapped admin',
    auth: { uid: 'spoof', token: { email: '69319100021@intrachai.ac.th', email_verified: false } },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Negative stock quantity manipulation',
    path: 'stores/main-store/products/prod_test_1',
    payload: { quantity: -5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Forged transaction without atomic product update',
    path: 'stores/main-store/transactions/tx_forged',
    payload: { type: 'IN', delta: 10, previousQty: 0, newQty: 10 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Transaction update or delete attempt',
    path: 'stores/main-store/transactions/tx_1',
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. ID poisoning with invalid characters',
    path: 'stores/main-store/products/bad$id',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Staff member attempting to edit sellPrice',
    path: 'stores/main-store/products/prod_test_1',
    payload: { sellPrice: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable createdAt overwrite',
    path: 'stores/main-store/products/prod_test_1',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Backdated timestamp injection',
    path: 'stores/main-store/transactions/tx_backdate',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unauthorized list query on store products',
    path: 'stores/main-store/products',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
