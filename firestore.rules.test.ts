/**
 * Phase 0 Security Rules Specification Test Suite
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules
 * (designed for @firebase/rules-unit-testing with the Firebase Emulator Suite).
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unverified Email Write on User Profile',
    operation: 'create',
    path: 'users/userA',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: false },
    payload: { uid: 'userA', displayName: 'A', email: 'a@example.com', phone: '', address: '', notes: '', savedCodes: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: 'users/userB',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'User Collection Scraping via List',
    operation: 'list',
    path: 'users',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection (isAdmin: true) on Profile',
    operation: 'create',
    path: 'users/userA',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { uid: 'userA', displayName: 'A', email: 'a@example.com', phone: '', address: '', notes: '', savedCodes: [], isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Document ID Poisoning on Order',
    operation: 'create',
    path: 'users/userA/orders/bad$id..invalid',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { orderId: 'bad$id..invalid', userId: 'userA', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned Order Without Parent User Document',
    operation: 'create',
    path: 'users/userNoProfile/orders/SS-1204-1001',
    auth: { uid: 'userNoProfile', email: 'orphan@example.com', email_verified: true },
    payload: { orderId: 'SS-1204-1001', userId: 'userNoProfile', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Identity Spoofing in Order Payload',
    operation: 'create',
    path: 'users/userA/orders/SS-1204-1002',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { orderId: 'SS-1204-1002', userId: 'userB', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Status Shortcutting on Order Create',
    operation: 'create',
    path: 'users/userA/orders/SS-1204-1003',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { orderId: 'SS-1204-1003', userId: 'userA', status: 'delivered' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Forged Client Timestamp on Order Create',
    operation: 'create',
    path: 'users/userA/orders/SS-1204-1004',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { orderId: 'SS-1204-1004', userId: 'userA', status: 'pending', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Terminal State Resurrection (cancelled -> pending)',
    operation: 'update',
    path: 'users/userA/orders/SS-1204-1005',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Poisoning & Total Tampering on Order Update',
    operation: 'update',
    path: 'users/userA/orders/SS-1204-1006',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { status: 'cancelled', totalNpr: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-Grant Admin Privilege Escalation',
    operation: 'create',
    path: 'admins/userA',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { uid: 'userA', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
];
