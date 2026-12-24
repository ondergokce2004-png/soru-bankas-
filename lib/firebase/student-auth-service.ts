import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from './client';
import {
  createStudentProfile,
  createTeacherProfilePending,
  getUserProfile,
  type FirestoreUserProfile,
} from './firestore-service';
import { LIMITS } from './schema-constants';

export interface StudentRegistrationInput {
  firstName: string;
  lastName: string;
  className?: string;
  email: string;
  password: string;
}

export interface TeacherRegistrationInput {
  firstName: string;
  lastName: string;
  branch?: string;
  schoolName?: string;
  email: string;
  password: string;
}

export interface StudentAuthResult {
  user: User;
  profile: FirestoreUserProfile;
}

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresi ile zaten bir hesap bulunuyor. Giriş yapmayı deneyebilirsiniz.';
    case 'auth/invalid-email':
      return 'Lütfen geçerli bir e-posta adresi girin.';
    case 'auth/weak-password':
      return `Şifre en az ${LIMITS.PASSWORD_MIN} karakter olmalıdır.`;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-posta adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol edin.';
    case 'auth/too-many-requests':
      return 'Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edip tekrar deneyin.';
    case 'auth/operation-not-allowed':
      return 'E-posta/Şifre ile giriş henüz Firebase Console üzerinden etkinleştirilmemiş. Yöneticiniz Authentication > Sign-in method bölümünden Email/Password sağlayıcısını açmalıdır.';
    case 'auth/user-disabled':
      return 'Bu hesap devre dışı bırakılmış. Lütfen yöneticiyle iletişime geçin.';
    default:
      return 'İşlem sırasında beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
  }
}

export async function registerStudentAccount(
  input: StudentRegistrationInput
): Promise<StudentAuthResult> {
  const firstName = input.firstName.trim().slice(0, LIMITS.FIRST_NAME_MAX);
  const lastName = input.lastName.trim().slice(0, LIMITS.LAST_NAME_MAX);
  const className = input.className?.trim().slice(0, LIMITS.CLASS_NAME_MAX);
  const email = input.email.trim().toLowerCase().slice(0, LIMITS.EMAIL_MAX);

  const credential = await createUserWithEmailAndPassword(auth, email, input.password);
  const displayName = `${firstName} ${lastName}`.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);

  try {
    await updateProfile(credential.user, { displayName });
  } catch {
    // Non-fatal: Firestore profile stores canonical name
  }

  const profile = await createStudentProfile(credential.user, firstName, lastName, className);
  return { user: credential.user, profile };
}

export async function registerTeacherAccount(
  input: TeacherRegistrationInput
): Promise<StudentAuthResult> {
  const firstName = input.firstName.trim().slice(0, LIMITS.FIRST_NAME_MAX);
  const lastName = input.lastName.trim().slice(0, LIMITS.LAST_NAME_MAX);
  const branch = input.branch?.trim().slice(0, LIMITS.BRANCH_NAME_MAX);
  const schoolName = input.schoolName?.trim().slice(0, LIMITS.SCHOOL_NAME_MAX);
  const email = input.email.trim().toLowerCase().slice(0, LIMITS.EMAIL_MAX);

  const credential = await createUserWithEmailAndPassword(auth, email, input.password);
  const displayName = `${firstName} ${lastName}`.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);

  try {
    await updateProfile(credential.user, { displayName });
  } catch {
    // Non-fatal
  }

  const profile = await createTeacherProfilePending(
    credential.user,
    firstName,
    lastName,
    branch,
    schoolName
  );
  return { user: credential.user, profile };
}

export async function signInStudentAccount(
  email: string,
  password: string
): Promise<{ user: User; profile: FirestoreUserProfile | null }> {
  const cleanEmail = email.trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const profile = await getUserProfile(credential.user.uid);
  return { user: credential.user, profile };
}

export async function signInTeacherAccount(
  email: string,
  password: string
): Promise<{ user: User; profile: FirestoreUserProfile | null }> {
  const cleanEmail = email.trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const profile = await getUserProfile(credential.user.uid);
  return { user: credential.user, profile };
}

export async function sendStudentPasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'auth/user-not-found') {
      return;
    }
    throw error;
  }
}
