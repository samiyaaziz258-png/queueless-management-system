import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { FIELD_LIMITS } from '../lib/utils';
import { Organization, QueueService } from '../types/queue';

export function subscribeServices(
  callback: (services: QueueService[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'services';
  const q = query(collection(db, path), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<QueueService, 'id'>),
      }));
      callback(items);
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

export function subscribeActiveServices(
  callback: (services: QueueService[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'services';
  const q = query(collection(db, path), where('isActive', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QueueService, 'id'>),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      callback(items);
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

export function subscribeServiceById(
  serviceId: string,
  callback: (service: QueueService | null) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `services/${serviceId}`;
  return onSnapshot(
    doc(db, 'services', serviceId),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback({ id: snap.id, ...(snap.data() as Omit<QueueService, 'id'>) });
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

export async function createService(input: {
  organization: Organization;
  name: string;
  description: string;
  tokenPrefix: string;
  estimatedMinutesPerCustomer: number;
}): Promise<string> {
  const name = input.name.trim().slice(0, FIELD_LIMITS.SERVICE_NAME_MAX);
  const description = input.description.trim().slice(0, FIELD_LIMITS.SERVICE_DESC_MAX);
  const prefix = input.tokenPrefix.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, FIELD_LIMITS.TOKEN_PREFIX_MAX);
  const estMinutes = Math.min(240, Math.max(1, Math.round(input.estimatedMinutesPerCustomer)));

  if (name.length < FIELD_LIMITS.SERVICE_NAME_MIN) {
    throw new Error(`Service name must be at least ${FIELD_LIMITS.SERVICE_NAME_MIN} characters.`);
  }
  if (!FIELD_LIMITS.TOKEN_PREFIX_REGEX.test(prefix)) {
    throw new Error('Token prefix must be 1 to 4 uppercase letters (e.g., Q, REG, LAB).');
  }

  const batch = writeBatch(db);
  const serviceRef = doc(collection(db, 'services'));
  const counterRef = doc(db, 'tokenCounters', serviceRef.id);
  const now = serverTimestamp();

  batch.set(serviceRef, {
    organizationId: input.organization.id,
    organizationName: input.organization.name.slice(0, FIELD_LIMITS.ORG_NAME_MAX),
    organizationType: input.organization.type,
    name,
    description,
    tokenPrefix: prefix,
    estimatedMinutesPerCustomer: estMinutes,
    isActive: true,
    currentServingEntryId: null,
    currentServingToken: null,
    currentServingSequence: null,
    waitingCount: 0,
    waitingSequences: [],
    completedTodayCount: 0,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(counterRef, {
    serviceId: serviceRef.id,
    prefix,
    currentCount: 0,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return serviceRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `services/${serviceRef.id}`);
  }
}

export async function updateService(
  serviceId: string,
  input: Partial<
    Pick<
      QueueService,
      'name' | 'description' | 'tokenPrefix' | 'estimatedMinutesPerCustomer' | 'isActive'
    >
  >
): Promise<void> {
  const path = `services/${serviceId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.name !== undefined) {
    const clean = input.name.trim().slice(0, FIELD_LIMITS.SERVICE_NAME_MAX);
    if (clean.length < FIELD_LIMITS.SERVICE_NAME_MIN) {
      throw new Error(`Service name must be at least ${FIELD_LIMITS.SERVICE_NAME_MIN} characters.`);
    }
    payload.name = clean;
  }
  if (input.description !== undefined) {
    payload.description = input.description.trim().slice(0, FIELD_LIMITS.SERVICE_DESC_MAX);
  }
  if (input.tokenPrefix !== undefined) {
    const cleanPrefix = input.tokenPrefix
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, FIELD_LIMITS.TOKEN_PREFIX_MAX);
    if (!FIELD_LIMITS.TOKEN_PREFIX_REGEX.test(cleanPrefix)) {
      throw new Error('Token prefix must be 1 to 4 uppercase letters.');
    }
    payload.tokenPrefix = cleanPrefix;
  }
  if (input.estimatedMinutesPerCustomer !== undefined) {
    payload.estimatedMinutesPerCustomer = Math.min(
      240,
      Math.max(1, Math.round(input.estimatedMinutesPerCustomer))
    );
  }
  if (input.isActive !== undefined) {
    payload.isActive = input.isActive;
  }

  try {
    await updateDoc(doc(db, 'services', serviceId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function seedStarterOrganizationsAndServices(): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  const orgSpecs = [
    {
      name: 'Civic General Clinic',
      type: 'clinic' as const,
      location: 'Main Medical Plaza, Floor 1',
      description: 'Outpatient consultation, pharmacy pickup, and diagnostics.',
      services: [
        {
          name: 'General Consultation',
          prefix: 'Q',
          mins: 12,
          desc: 'Primary care physician walk-in and appointment check-in.',
        },
        {
          name: 'Laboratory & Bloodwork',
          prefix: 'L',
          mins: 8,
          desc: 'Diagnostic sample collection and lab intake.',
        },
      ],
    },
    {
      name: 'Northbridge University',
      type: 'university' as const,
      location: 'Student Services Center',
      description: 'Academic advising, registrar documents, and financial aid.',
      services: [
        {
          name: 'Registrar & Transcripts',
          prefix: 'R',
          mins: 10,
          desc: 'Enrollment verification and official transcript requests.',
        },
        {
          name: 'Financial Aid Advising',
          prefix: 'F',
          mins: 15,
          desc: 'Tuition billing, scholarships, and aid counseling.',
        },
      ],
    },
    {
      name: 'First Meridian Bank',
      type: 'bank' as const,
      location: 'Downtown Financial District',
      description: 'Retail banking, teller services, and account opening.',
      services: [
        {
          name: 'Teller & Cash Services',
          prefix: 'B',
          mins: 6,
          desc: 'Deposits, withdrawals, wire requests, and cashier checks.',
        },
      ],
    },
    {
      name: 'Metro Permit & Citizen Office',
      type: 'office' as const,
      location: 'Civic Annex, Suite 200',
      description: 'Municipal permits, identity renewals, and document certification.',
      services: [
        {
          name: 'Permit & Licensing Desk',
          prefix: 'P',
          mins: 10,
          desc: 'Business license renewals and municipal permit applications.',
        },
      ],
    },
  ];

  for (const org of orgSpecs) {
    const orgRef = doc(collection(db, 'organizations'));
    batch.set(orgRef, {
      name: org.name,
      type: org.type,
      location: org.location,
      description: org.description,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    for (const svc of org.services) {
      const svcRef = doc(collection(db, 'services'));
      const counterRef = doc(db, 'tokenCounters', svcRef.id);

      batch.set(svcRef, {
        organizationId: orgRef.id,
        organizationName: org.name,
        organizationType: org.type,
        name: svc.name,
        description: svc.desc,
        tokenPrefix: svc.prefix,
        estimatedMinutesPerCustomer: svc.mins,
        isActive: true,
        currentServingEntryId: null,
        currentServingToken: null,
        currentServingSequence: null,
        waitingCount: 0,
        waitingSequences: [],
        completedTodayCount: 0,
        createdAt: now,
        updatedAt: now,
      });

      batch.set(counterRef, {
        serviceId: svcRef.id,
        prefix: svc.prefix,
        currentCount: 0,
        updatedAt: now,
      });
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'organizations/seed');
  }
}

export async function ensureStarterDataIfEmpty(): Promise<boolean> {
  try {
    const [orgSnap, svcSnap] = await Promise.all([
      getDocs(query(collection(db, 'organizations'), limit(1))),
      getDocs(query(collection(db, 'services'), limit(1))),
    ]);
    if (!orgSnap.empty || !svcSnap.empty) {
      return false;
    }
    await seedStarterOrganizationsAndServices();
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'organizations/seed-check');
  }
}
