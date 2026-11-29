import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  FIELD_LIMITS,
  formatTokenNumber,
  generatePrivateTrackingRef,
  normalizeTrackingRef,
} from '../lib/utils';
import { QueueEntry, QueueService } from '../types/queue';

export interface JoinQueueResult {
  trackingRef: string;
  tokenNumber: string;
  sequenceNumber: number;
}

export interface RecallResult {
  outcome: 'serving' | 'waiting';
  tokenNumber: string;
}

/**
 * Customer: Subscribe to their single ticket using their private tracking credential.
 */
export function subscribeTicketByTrackingRef(
  trackingRef: string,
  callback: (entry: QueueEntry | null) => void,
  onError?: (err: Error) => void
): () => void {
  const normalized = normalizeTrackingRef(trackingRef);
  const path = `queueEntries/${normalized}`;
  return onSnapshot(
    doc(db, 'queueEntries', normalized),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback({ id: snap.id, ...(snap.data() as Omit<QueueEntry, 'id'>) });
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Customer: Single-doc lookup using private tracking credential.
 */
export async function getTicketByTrackingRef(trackingRef: string): Promise<QueueEntry | null> {
  const normalized = normalizeTrackingRef(trackingRef);
  const path = `queueEntries/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'queueEntries', normalized));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<QueueEntry, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Admin only: Subscribe to all queue entries for a specific service in real time.
 * Uses single-field where() + client sort by sequenceNumber so no composite index is needed.
 */
export function subscribeServiceQueueEntries(
  serviceId: string,
  callback: (entries: QueueEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `queueEntries?serviceId=${serviceId}`;
  const q = query(collection(db, 'queueEntries'), where('serviceId', '==', serviceId));
  return onSnapshot(
    q,
    (snapshot) => {
      const entries = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QueueEntry, 'id'>),
        }))
        .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
      callback(entries);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Customer: Atomically join an active service queue using a Firestore transaction.
 */
export async function joinQueue(input: {
  serviceId: string;
  customerName: string;
  notes?: string;
}): Promise<JoinQueueResult> {
  const cleanName = input.customerName.trim().slice(0, FIELD_LIMITS.CUSTOMER_NAME_MAX);
  const cleanNotes = (input.notes || '').trim().slice(0, FIELD_LIMITS.NOTES_MAX);

  if (cleanName.length < FIELD_LIMITS.CUSTOMER_NAME_MIN) {
    throw new Error(`Please enter your name (at least ${FIELD_LIMITS.CUSTOMER_NAME_MIN} characters).`);
  }

  const trackingRef = generatePrivateTrackingRef();
  const serviceRef = doc(db, 'services', input.serviceId);
  const counterRef = doc(db, 'tokenCounters', input.serviceId);
  const entryRef = doc(db, 'queueEntries', trackingRef);

  try {
    return await runTransaction(db, async (tx) => {
      const serviceSnap = await tx.get(serviceRef);
      if (!serviceSnap.exists()) {
        throw new Error('The selected service no longer exists.');
      }
      const service = serviceSnap.data() as Omit<QueueService, 'id'>;
      if (!service.isActive) {
        throw new Error('This service queue is currently closed and not accepting new customers.');
      }

      const counterSnap = await tx.get(counterRef);
      const currentCount = counterSnap.exists() ? Number(counterSnap.data().currentCount || 0) : 0;
      const nextSeq = currentCount + 1;
      const prefix = service.tokenPrefix || 'Q';
      const tokenNumber = formatTokenNumber(prefix, nextSeq);

      const existingWaiting = Array.isArray(service.waitingSequences)
        ? service.waitingSequences
        : [];
      const nextWaiting = [...existingWaiting, nextSeq].sort((a, b) => a - b);
      const now = serverTimestamp();

      if (counterSnap.exists()) {
        tx.update(counterRef, { currentCount: nextSeq, updatedAt: now });
      } else {
        tx.set(counterRef, {
          serviceId: input.serviceId,
          prefix,
          currentCount: nextSeq,
          updatedAt: now,
        });
      }

      tx.set(entryRef, {
        id: trackingRef,
        trackingRef,
        serviceId: input.serviceId,
        serviceName: service.name.slice(0, FIELD_LIMITS.SERVICE_NAME_MAX),
        organizationId: service.organizationId,
        organizationName: service.organizationName.slice(0, FIELD_LIMITS.ORG_NAME_MAX),
        customerName: cleanName,
        notes: cleanNotes || null,
        tokenNumber,
        sequenceNumber: nextSeq,
        status: 'waiting',
        joinedAt: now,
        calledAt: null,
        completedAt: null,
        skippedAt: null,
        cancelledAt: null,
        updatedAt: now,
      });

      tx.update(serviceRef, {
        waitingSequences: nextWaiting,
        waitingCount: nextWaiting.length,
        updatedAt: now,
      });

      return { trackingRef, tokenNumber, sequenceNumber: nextSeq };
    });
  } catch (err) {
    if (err instanceof Error && !err.message.toLowerCase().includes('permission')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `queueEntries/${trackingRef}`);
  }
}

/**
 * Customer: Cancel their own waiting or skipped ticket.
 */
export async function cancelTicket(trackingRef: string): Promise<void> {
  const normalized = normalizeTrackingRef(trackingRef);
  const entryRef = doc(db, 'queueEntries', normalized);

  try {
    await runTransaction(db, async (tx) => {
      const entrySnap = await tx.get(entryRef);
      if (!entrySnap.exists()) {
        throw new Error('Ticket could not be found.');
      }
      const entry = entrySnap.data() as Omit<QueueEntry, 'id'>;
      if (entry.status !== 'waiting' && entry.status !== 'skipped') {
        throw new Error(`Cannot cancel a ticket that is already ${entry.status}.`);
      }

      const serviceRef = doc(db, 'services', entry.serviceId);
      const serviceSnap = await tx.get(serviceRef);
      const now = serverTimestamp();

      tx.update(entryRef, {
        status: 'cancelled',
        cancelledAt: now,
        updatedAt: now,
      });

      if (serviceSnap.exists() && entry.status === 'waiting') {
        const svc = serviceSnap.data() as Omit<QueueService, 'id'>;
        const nextWaiting = (svc.waitingSequences || []).filter(
          (n) => n !== entry.sequenceNumber
        );
        tx.update(serviceRef, {
          waitingSequences: nextWaiting,
          waitingCount: nextWaiting.length,
          updatedAt: now,
        });
      }
    });
  } catch (err) {
    if (err instanceof Error && !err.message.toLowerCase().includes('permission')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `queueEntries/${normalized}`);
  }
}

/**
 * Admin: Call the earliest eligible waiting customer for a service.
 */
export async function adminCallNextCustomer(
  serviceId: string
): Promise<{ entryId: string; tokenNumber: string; customerName: string }> {
  const path = `queueEntries?serviceId=${serviceId}`;
  try {
    const q = query(collection(db, 'queueEntries'), where('serviceId', '==', serviceId));
    const snap = await getDocs(q);
    const waitingCandidates = snap.docs
      .map((d) => ({ ref: d.ref, data: d.data() as Omit<QueueEntry, 'id'> }))
      .filter((item) => item.data.status === 'waiting')
      .sort((a, b) => a.data.sequenceNumber - b.data.sequenceNumber);

    if (waitingCandidates.length === 0) {
      throw new Error('There are no waiting customers in this queue.');
    }

    const candidateRef = waitingCandidates[0].ref;
    const serviceRef = doc(db, 'services', serviceId);

    return await runTransaction(db, async (tx) => {
      const [serviceSnap, candidateSnap] = await Promise.all([
        tx.get(serviceRef),
        tx.get(candidateRef),
      ]);

      if (!serviceSnap.exists()) {
        throw new Error('Service not found.');
      }
      const service = serviceSnap.data() as Omit<QueueService, 'id'>;
      if (service.currentServingEntryId) {
        throw new Error(
          'A customer is already being served on this counter. Complete or skip them first.'
        );
      }

      if (!candidateSnap.exists()) {
        throw new Error('Selected waiting ticket no longer exists. Please try again.');
      }
      const candidate = candidateSnap.data() as Omit<QueueEntry, 'id'>;
      if (candidate.status !== 'waiting') {
        throw new Error('Customer status changed concurrently. Please click Call Next again.');
      }

      const nextWaiting = (service.waitingSequences || []).filter(
        (n) => n !== candidate.sequenceNumber
      );
      const now = serverTimestamp();

      tx.update(candidateRef, {
        status: 'serving',
        calledAt: now,
        updatedAt: now,
      });

      tx.update(serviceRef, {
        currentServingEntryId: candidateSnap.id,
        currentServingToken: candidate.tokenNumber,
        currentServingSequence: candidate.sequenceNumber,
        waitingSequences: nextWaiting,
        waitingCount: nextWaiting.length,
        updatedAt: now,
      });

      return {
        entryId: candidateSnap.id,
        tokenNumber: candidate.tokenNumber,
        customerName: candidate.customerName,
      };
    });
  } catch (err) {
    if (err instanceof Error && !err.message.toLowerCase().includes('permission')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Admin: Complete the currently serving customer so the next waiting customer can be called.
 */
export async function adminCompleteService(serviceId: string, entryId: string): Promise<void> {
  const serviceRef = doc(db, 'services', serviceId);
  const entryRef = doc(db, 'queueEntries', entryId);

  try {
    await runTransaction(db, async (tx) => {
      const [serviceSnap, entrySnap] = await Promise.all([tx.get(serviceRef), tx.get(entryRef)]);
      if (!serviceSnap.exists() || !entrySnap.exists()) {
        throw new Error('Service or queue entry not found.');
      }
      const service = serviceSnap.data() as Omit<QueueService, 'id'>;
      const entry = entrySnap.data() as Omit<QueueEntry, 'id'>;

      if (entry.status !== 'serving' || service.currentServingEntryId !== entryId) {
        throw new Error('This ticket is not currently being served.');
      }

      const now = serverTimestamp();

      tx.update(entryRef, {
        status: 'completed',
        completedAt: now,
        updatedAt: now,
      });

      tx.update(serviceRef, {
        currentServingEntryId: null,
        currentServingToken: null,
        currentServingSequence: null,
        completedTodayCount: Number(service.completedTodayCount || 0) + 1,
        updatedAt: now,
      });
    });
  } catch (err) {
    if (err instanceof Error && !err.message.toLowerCase().includes('permission')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `queueEntries/${entryId}`);
  }
}

/**
 * Admin: Skip a serving or waiting customer.
 */
export async function adminSkipCustomer(serviceId: string, entryId: string): Promise<void> {
  const serviceRef = doc(db, 'services', serviceId);
  const entryRef = doc(db, 'queueEntries', entryId);

  try {
    await runTransaction(db, async (tx) => {
      const [serviceSnap, entrySnap] = await Promise.all([tx.get(serviceRef), tx.get(entryRef)]);
      if (!serviceSnap.exists() || !entrySnap.exists()) {
        throw new Error('Service or queue entry not found.');
      }
      const service = serviceSnap.data() as Omit<QueueService, 'id'>;
      const entry = entrySnap.data() as Omit<QueueEntry, 'id'>;

      if (entry.status !== 'serving' && entry.status !== 'waiting') {
        throw new Error('Only serving or waiting tickets can be skipped.');
      }

      const now = serverTimestamp();
      const serviceUpdate: Record<string, unknown> = { updatedAt: now };

      if (entry.status === 'serving' && service.currentServingEntryId === entryId) {
        serviceUpdate.currentServingEntryId = null;
        serviceUpdate.currentServingToken = null;
        serviceUpdate.currentServingSequence = null;
      }

      if (entry.status === 'waiting') {
        const nextWaiting = (service.waitingSequences || []).filter(
          (n) => n !== entry.sequenceNumber
        );
        serviceUpdate.waitingSequences = nextWaiting;
        serviceUpdate.waitingCount = nextWaiting.length;
      }

      tx.update(entryRef, {
        status: 'skipped',
        skippedAt: now,
        updatedAt: now,
      });

      tx.update(serviceRef, serviceUpdate);
    });
  } catch (err) {
    if (err instanceof Error && !err.message.toLowerCase().includes('permission')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `queueEntries/${entryId}`);
  }
}

/**
 * Admin: Recall a skipped customer.
 * If counter is idle, moves directly to Serving; otherwise returns them to the waiting queue.
 */
export async function adminRecallCustomer(
  serviceId: string,
  entryId: string
): Promise<RecallResult> {
  const serviceRef = doc(db, 'services', serviceId);
  const entryRef = doc(db, 'queueEntries', entryId);

  try {
    return await runTransaction(db, async (tx) => {
      const [serviceSnap, entrySnap] = await Promise.all([tx.get(serviceRef), tx.get(entryRef)]);
      if (!serviceSnap.exists() || !entrySnap.exists()) {
        throw new Error('Service or queue entry not found.');
      }
      const service = serviceSnap.data() as Omit<QueueService, 'id'>;
      const entry = entrySnap.data() as Omit<QueueEntry, 'id'>;

      if (entry.status !== 'skipped') {
        throw new Error('Only skipped tickets can be recalled.');
      }

      const now = serverTimestamp();

      if (!service.currentServingEntryId) {
        tx.update(entryRef, {
          status: 'serving',
          calledAt: now,
          updatedAt: now,
        });
        tx.update(serviceRef, {
          currentServingEntryId: entryId,
          currentServingToken: entry.tokenNumber,
          currentServingSequence: entry.sequenceNumber,
          updatedAt: now,
        });
        return { outcome: 'serving', tokenNumber: entry.tokenNumber };
      }

      const nextWaiting = Array.from(
        new Set([...(service.waitingSequences || []), entry.sequenceNumber])
      ).sort((a, b) => a - b);

      tx.update(entryRef, {
        status: 'waiting',
        updatedAt: now,
      });
      tx.update(serviceRef, {
        waitingSequences: nextWaiting,
        waitingCount: nextWaiting.length,
        updatedAt: now,
      });

      return { outcome: 'waiting', tokenNumber: entry.tokenNumber };
    });
  } catch (err) {
    if (err instanceof Error && !err.message.toLowerCase().includes('permission')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `queueEntries/${entryId}`);
  }
}
