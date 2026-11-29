import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { FIELD_LIMITS } from '../lib/utils';
import { AdminProfile } from '../types/queue';

interface AuthContextValue {
  user: User | null;
  adminProfile: AdminProfile | null;
  loading: boolean;
  isAuthorizedAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfile: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = undefined;
      }

      setUser(firebaseUser);
      if (!firebaseUser) {
        setAdminProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const profilePath = `adminProfiles/${firebaseUser.uid}`;
      const profileRef = doc(db, 'adminProfiles', firebaseUser.uid);

      unsubProfile = onSnapshot(
        profileRef,
        async (snap) => {
          if (snap.exists()) {
            const data = snap.data() as Omit<AdminProfile, 'uid'>;
            setAdminProfile({ uid: snap.id, ...data });
            setLoading(false);
            return;
          }

          // Bootstrapped owner auto-registration if verified email matches BOOTSTRAPPED_ADMIN_EMAIL
          const isBootstrappedOwner =
            firebaseUser.emailVerified &&
            firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

          if (isBootstrappedOwner && firebaseUser.email) {
            try {
              const displayName = (
                firebaseUser.displayName?.trim() ||
                firebaseUser.email.split('@')[0] ||
                'Administrator'
              ).slice(0, FIELD_LIMITS.ADMIN_NAME_MAX);

              await setDoc(profileRef, {
                uid: firebaseUser.uid,
                email: firebaseUser.email.slice(0, 160),
                displayName:
                  displayName.length >= FIELD_LIMITS.ADMIN_NAME_MIN
                    ? displayName
                    : 'Administrator',
                role: 'superadmin',
                isActive: true,
                createdAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, profilePath);
            }
          } else {
            setAdminProfile(null);
            setLoading(false);
          }
        },
        (err) => {
          setAdminProfile(null);
          setLoading(false);
          try {
            handleFirestoreError(err, OperationType.GET, profilePath);
          } catch {
            // Structured error logged in handleFirestoreError; keep auth state recoverable
          }
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const isBootstrappedOwner = Boolean(
    user?.emailVerified &&
      user?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );

  const isAuthorizedAdmin = Boolean(
    user &&
      user.emailVerified &&
      (isBootstrappedOwner || (adminProfile && adminProfile.isActive))
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        adminProfile,
        loading,
        isAuthorizedAdmin,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
