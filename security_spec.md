# QueueLess Security Specification

## 1. Data Invariants
1. **Service-Token Atomicity**: A `queueEntries/{trackingRef}` document cannot be created without atomically incrementing `tokenCounters/{serviceId}` (`sequenceNumber == getAfter(tokenCounters).currentCount`) and atomically incrementing `services/{serviceId}.waitingCount`.
2. **Closed Service Guard**: Customers cannot create a `queueEntries` document or increment `tokenCounters` / `services.waitingCount` when `services/{serviceId}.isActive == false`.
3. **Single Serving Customer**: Only active administrators may set `status` to `'serving'` or `'completed'` or `'skipped'`, and `services/{serviceId}.currentServingEntryId` tracks at most one active ticket at a time.
4. **Customer Privacy & PII Isolation**: Unauthenticated users cannot `list` `queueEntries` or `adminProfiles`. Single-document `get` on `queueEntries/{trackingRef}` requires knowledge of the high-entropy `QL-[A-Z0-9]{20,32}` tracking credential.
5. **Customer Cancellation Only**: Customers can only transition their own `waiting` or `skipped` ticket to `cancelled` (with server timestamp `request.time`) and cannot modify `status` to `serving` or `completed` or alter `sequenceNumber` or `tokenNumber`.
6. **Admin RBAC Integrity**: Users cannot self-register or promote themselves in `adminProfiles/{uid}`. Only verified administrators (bootstrapped owner email or active `adminProfiles` record) can manage organizations, services, and queues.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Queue List Scrape**: `getDocs(collection(db, 'queueEntries'))` without admin auth -> DENIED.
2. **Unauthenticated Admin Profile Read**: `getDoc(doc(db, 'adminProfiles', 'someUid'))` without auth -> DENIED.
3. **Self-Promotion in Admin Profiles**: Non-admin authenticated user creates `adminProfiles/{uid}` with `role: 'superadmin', isActive: true` -> DENIED.
4. **Closed Service Join**: Customer attempts to create `queueEntries/{trackingRef}` for a service with `isActive: false` -> DENIED.
5. **Customer Self-Serving Escalation**: Customer creates `queueEntries/{trackingRef}` with `status: 'serving'` -> DENIED.
6. **Customer Status Tampering**: Customer updates their existing `queueEntries/{trackingRef}` to `status: 'completed'` -> DENIED.
7. **Token Sequence Forgery (Bypassing Counter)**: Customer creates `queueEntries/{trackingRef}` with `sequenceNumber: 999` without atomically incrementing `tokenCounters/{serviceId}` -> DENIED.
8. **Shadow Field Injection**: Customer includes `isPriorityVip: true` on `queueEntries/{trackingRef}` creation -> DENIED.
9. **Timestamp Spoofing**: Customer submits `joinedAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()` -> DENIED.
10. **Terminal State Mutation**: Customer tries to re-open a `cancelled` or `completed` ticket back to `waiting` -> DENIED.
11. **Path ID Poisoning**: Attacker writes to `queueEntries/short` or a 500-char ID -> DENIED.
12. **Unauthenticated Service Deactivation**: Customer tries to update `services/{serviceId}` setting `isActive: false` -> DENIED.
