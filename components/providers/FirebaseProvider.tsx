'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from '@/lib/firebase/client';
import {
  checkAdminDocExists,
  ensureTeacherProfile,
  getUserProfile,
  type FirestoreUserProfile,
  type UserAccountRole,
} from '@/lib/firebase/firestore-service';
import {
  normalizeStudentPermissions,
  normalizeTeacherPermissions,
  type StudentPermissions,
  type TeacherApprovalStatus,
  type TeacherPermissions,
} from '@/lib/data/next-gen';

export interface AdminSessionInfo {
  token: string;
  username: string;
  role: 'super_admin';
  source: 'env' | 'claimed';
}

interface FirebaseContextValue {
  user: User | null;
  userProfile: FirestoreUserProfile | null;
  userRole: UserAccountRole | null;
  isStudent: boolean;
  authReady: boolean;
  isFirebaseAdmin: boolean;
  isBootstrappedAdmin: boolean;
  adminSession: AdminSessionInfo | null;
  hasTeacherAccess: boolean;
  teacherApprovalStatus: TeacherApprovalStatus;
  isTeacherApproved: boolean;
  teacherPermissions: TeacherPermissions;
  studentPermissions: StudentPermissions;
  isStudentRestrictionActive: boolean;
  isStudentFullyRestricted: boolean;
  isStudentAccessActive: boolean;
  studentAccessExpired: boolean;
  signInWithGoogle: () => Promise<User>;
  setAdminSession: (session: AdminSessionInfo | null) => void;
  refreshProfile: () => Promise<FirestoreUserProfile | null>;
  signOutAll: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function isGoogleProviderUser(u: User): boolean {
  return u.providerData.some((p) => p.providerId === 'google.com');
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<FirestoreUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [adminSession, setAdminSessionState] = useState<AdminSessionInfo | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    const tick = window.setTimeout(() => setNowMs(Date.now()), 0);
    const interval = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      window.clearTimeout(tick);
      window.clearInterval(interval);
    };
  }, []);

  const loadUserContext = useCallback(async (nextUser: User | null): Promise<FirestoreUserProfile | null> => {
    setNowMs(Date.now());
    if (!nextUser) {
      setUserProfile(null);
      setIsFirebaseAdmin(false);
      return null;
    }

    let profile: FirestoreUserProfile | null = null;
    try {
      profile = await getUserProfile(nextUser.uid);
    } catch {
      profile = null;
    }

    const googleUser = isGoogleProviderUser(nextUser);
    if (googleUser && nextUser.emailVerified) {
      const isBootstrap = nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      if (isBootstrap) {
        setIsFirebaseAdmin(true);
      } else {
        setIsFirebaseAdmin(await checkAdminDocExists(nextUser.uid));
      }
      if (!profile) {
        try {
          await ensureTeacherProfile(nextUser);
          profile = await getUserProfile(nextUser.uid);
        } catch {
          // Non-fatal
        }
      }
    } else {
      setIsFirebaseAdmin(false);
    }

    setUserProfile(profile);
    return profile;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      await loadUserContext(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [loadUserContext]);

  const refreshProfile = useCallback(async (): Promise<FirestoreUserProfile | null> => {
    if (!auth.currentUser) {
      setUserProfile(null);
      return null;
    }
    return loadUserContext(auth.currentUser);
  }, [loadUserContext]);

  const signInWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    if (credential.user.emailVerified) {
      await ensureTeacherProfile(credential.user);
      await loadUserContext(credential.user);
    }
    return credential.user;
  }, [loadUserContext]);

  const setAdminSession = useCallback((session: AdminSessionInfo | null) => {
    setAdminSessionState(session);
  }, []);

  const signOutAll = useCallback(async () => {
    if (adminSession) {
      try {
        await fetch('/api/admin-auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminSession.token}` },
        });
      } catch {
        // Ignore
      }
      setAdminSessionState(null);
    }
    if (auth.currentUser) {
      await signOut(auth);
    }
    setUserProfile(null);
    setIsFirebaseAdmin(false);
  }, [adminSession]);

  const isBootstrappedAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );

  const userRole: UserAccountRole | null = userProfile?.role
    ?? (user ? (isGoogleProviderUser(user) ? 'teacher' : 'student') : null);

  const isStudent = Boolean(user && userRole === 'student' && !adminSession);

  const teacherApprovalStatus: TeacherApprovalStatus = (() => {
    if (adminSession || isFirebaseAdmin || isBootstrappedAdmin) return 'approved';
    if (userRole !== 'teacher') return 'pending';
    if (userProfile?.approvalStatus) return userProfile.approvalStatus;
    if (user && isGoogleProviderUser(user)) return 'approved';
    return 'pending';
  })();

  const isTeacherApproved = teacherApprovalStatus === 'approved';
  const teacherPermissions = normalizeTeacherPermissions(userProfile?.teacherPermissions);
  const studentPermissions = normalizeStudentPermissions(userProfile?.studentPermissions);

  const hasTeacherAccess = Boolean(
    adminSession || isFirebaseAdmin || (user && userRole === 'teacher' && isTeacherApproved)
  );

  const restrictionStartMs = userProfile?.restrictionStart?.toMillis?.() ?? null;
  const restrictionEndMs = userProfile?.restrictionEnd?.toMillis?.() ?? null;
  const isStudentRestrictionActive = Boolean(
    isStudent &&
      nowMs > 0 &&
      (restrictionStartMs !== null || restrictionEndMs !== null) &&
      (restrictionStartMs === null || nowMs >= restrictionStartMs) &&
      (restrictionEndMs === null || nowMs <= restrictionEndMs)
  );

  const isStudentFullyRestricted = Boolean(
    isStudentRestrictionActive && userProfile?.blockAllDuringRestriction
  );

  const accessExpiresMs = userProfile?.accessExpiresAt?.toMillis?.() ?? null;
  const studentAccessExpired = Boolean(
    isStudent &&
      nowMs > 0 &&
      userProfile?.accessCodeActivated === true &&
      accessExpiresMs !== null &&
      accessExpiresMs <= nowMs
  );

  const isStudentAccessActive = Boolean(
    isStudent &&
      userProfile?.accessCodeActivated === true &&
      (accessExpiresMs === null || (nowMs > 0 && accessExpiresMs > nowMs))
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        userProfile,
        userRole,
        isStudent,
        authReady,
        isFirebaseAdmin,
        isBootstrappedAdmin,
        adminSession,
        hasTeacherAccess,
        teacherApprovalStatus,
        isTeacherApproved,
        teacherPermissions,
        studentPermissions,
        isStudentRestrictionActive,
        isStudentFullyRestricted,
        isStudentAccessActive,
        studentAccessExpired,
        signInWithGoogle,
        setAdminSession,
        refreshProfile,
        signOutAll,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error('useFirebase must be used inside FirebaseProvider');
  return ctx;
}
