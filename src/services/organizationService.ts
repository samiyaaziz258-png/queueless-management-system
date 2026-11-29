import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { FIELD_LIMITS } from '../lib/utils';
import { Organization, OrganizationType } from '../types/queue';

export function subscribeOrganizations(
  callback: (orgs: Organization[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'organizations';
  const q = query(collection(db, path), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Organization, 'id'>),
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

export function subscribeActiveOrganizations(
  callback: (orgs: Organization[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'organizations';
  const q = query(collection(db, path), where('isActive', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Organization, 'id'>),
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

export async function createOrganization(input: {
  name: string;
  type: OrganizationType;
  location: string;
  description: string;
}): Promise<string> {
  const name = input.name.trim().slice(0, FIELD_LIMITS.ORG_NAME_MAX);
  const location = input.location.trim().slice(0, FIELD_LIMITS.ORG_LOCATION_MAX);
  const description = input.description.trim().slice(0, FIELD_LIMITS.ORG_DESC_MAX);

  if (name.length < FIELD_LIMITS.ORG_NAME_MIN) {
    throw new Error(`Organization name must be at least ${FIELD_LIMITS.ORG_NAME_MIN} characters.`);
  }
  if (location.length < FIELD_LIMITS.ORG_LOCATION_MIN) {
    throw new Error(`Location must be at least ${FIELD_LIMITS.ORG_LOCATION_MIN} characters.`);
  }

  const orgRef = doc(collection(db, 'organizations'));
  const path = `organizations/${orgRef.id}`;
  const now = serverTimestamp();

  try {
    await setDoc(orgRef, {
      name,
      type: input.type,
      location,
      description,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    return orgRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateOrganization(
  orgId: string,
  input: Partial<Pick<Organization, 'name' | 'type' | 'location' | 'description' | 'isActive'>>
): Promise<void> {
  const path = `organizations/${orgId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.name !== undefined) {
    const clean = input.name.trim().slice(0, FIELD_LIMITS.ORG_NAME_MAX);
    if (clean.length < FIELD_LIMITS.ORG_NAME_MIN) {
      throw new Error(`Organization name must be at least ${FIELD_LIMITS.ORG_NAME_MIN} characters.`);
    }
    payload.name = clean;
  }
  if (input.location !== undefined) {
    const clean = input.location.trim().slice(0, FIELD_LIMITS.ORG_LOCATION_MAX);
    if (clean.length < FIELD_LIMITS.ORG_LOCATION_MIN) {
      throw new Error(`Location must be at least ${FIELD_LIMITS.ORG_LOCATION_MIN} characters.`);
    }
    payload.location = clean;
  }
  if (input.description !== undefined) {
    payload.description = input.description.trim().slice(0, FIELD_LIMITS.ORG_DESC_MAX);
  }
  if (input.type !== undefined) {
    payload.type = input.type;
  }
  if (input.isActive !== undefined) {
    payload.isActive = input.isActive;
  }

  try {
    await updateDoc(doc(db, 'organizations', orgId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
