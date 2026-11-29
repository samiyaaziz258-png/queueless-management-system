import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { FIELD_LIMITS } from '../lib/utils';
import { AdminProfile } from '../types/queue';

export function subscribeAdminProfiles(
  callback: (admins: AdminProfile[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'adminProfiles';
  const q = query(collection(db, path), where('role', 'in', ['admin', 'superadmin']));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          uid: d.id,
          ...(d.data() as Omit<AdminProfile, 'uid'>),
        }))
        .sort((a, b) => a.displayName.localeCompare(b.displayName));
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

export async function upsertAdminProfile(input: {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'superadmin';
}): Promise<void> {
  const uid = input.uid.trim();
  const email = input.email.trim().slice(0, 160);
  const displayName = input.displayName.trim().slice(0, FIELD_LIMITS.ADMIN_NAME_MAX);

  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) {
    throw new Error('Please enter a valid Firebase Auth UID.');
  }
  if (!email.includes('@') || email.length < 5) {
    throw new Error('Please enter a valid email address.');
  }
  if (displayName.length < FIELD_LIMITS.ADMIN_NAME_MIN) {
    throw new Error(`Display name must be at least ${FIELD_LIMITS.ADMIN_NAME_MIN} characters.`);
  }

  const path = `adminProfiles/${uid}`;
  try {
    await setDoc(doc(db, 'adminProfiles', uid), {
      uid,
      email,
      displayName,
      role: input.role,
      isActive: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleAdminActive(uid: string, isActive: boolean): Promise<void> {
  const path = `adminProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'adminProfiles', uid), { isActive });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
