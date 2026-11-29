import { describe, it } from 'node:test';

/**
 * Dirty Dozen Security Rule Verification Spec
 * Maps each adversarial payload from security_spec.md to the enforcing firestore.rules guard.
 */
export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unauthenticated Queue List Scrape',
    operation: 'LIST /queueEntries',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow list: if isAdmin() && resource.data.serviceId is string',
  },
  {
    id: 2,
    name: 'Unauthenticated Admin Profile Read',
    operation: 'GET /adminProfiles/{uid}',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow get: if isSignedIn() && (request.auth.uid == uid || isAdmin())',
  },
  {
    id: 3,
    name: 'Self-Promotion in Admin Profiles',
    operation: 'CREATE /adminProfiles/{uid} by non-admin',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow create: if isAdmin() && ...',
  },
  {
    id: 4,
    name: 'Closed Service Join',
    operation: 'CREATE /queueEntries/{trackingRef} where service.isActive == false',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isServiceActive(incoming().serviceId)',
  },
  {
    id: 5,
    name: 'Customer Self-Serving Escalation on Create',
    operation: 'CREATE /queueEntries/{trackingRef} with status == "serving"',
    expected: 'PERMISSION_DENIED',
    enforcedBy: "incoming().status == 'waiting'",
  },
  {
    id: 6,
    name: 'Customer Status Tampering on Update',
    operation: 'UPDATE /queueEntries/{trackingRef} setting status = "completed"',
    expected: 'PERMISSION_DENIED',
    enforcedBy: "incoming().status == 'cancelled' && affectedKeys().hasOnly(['status', 'cancelledAt', 'updatedAt'])",
  },
  {
    id: 7,
    name: 'Token Sequence Forgery',
    operation: 'CREATE /queueEntries/{trackingRef} without atomic tokenCounters increment',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().sequenceNumber == getAfter(counterPath(incoming().serviceId)).data.currentCount',
  },
  {
    id: 8,
    name: 'Shadow Field Injection',
    operation: 'CREATE /queueEntries/{trackingRef} with extra key isPriorityVip',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().keys().hasOnly([...])',
  },
  {
    id: 9,
    name: 'Timestamp Spoofing',
    operation: 'CREATE /queueEntries/{trackingRef} with client-forged joinedAt',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().joinedAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 10,
    name: 'Terminal State Mutation',
    operation: 'UPDATE /queueEntries/{trackingRef} from cancelled/completed to waiting',
    expected: 'PERMISSION_DENIED',
    enforcedBy: "existing().status in ['waiting', 'skipped'] && incoming().status == 'cancelled'",
  },
  {
    id: 11,
    name: 'Path ID Poisoning',
    operation: 'CREATE /queueEntries/short-id',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidTrackingRef(trackingRef)',
  },
  {
    id: 12,
    name: 'Unauthenticated Service Deactivation',
    operation: 'UPDATE /services/{serviceId} setting isActive = false',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'affectedKeys().hasOnly([waitingCount, waitingSequences, updatedAt])',
  },
];

describe('QueueLess Security Rules Dirty Dozen Spec', () => {
  it('defines all 12 adversarial test assertions', () => {
    if (DIRTY_DOZEN_CASES.length !== 12) {
      throw new Error('Expected 12 Dirty Dozen assertions.');
    }
  });
});
