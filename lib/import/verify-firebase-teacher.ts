import { createVerify } from 'node:crypto';
import firebaseConfig from '@/firebase-applet-config.json';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const BOOTSTRAPPED_ADMIN_EMAIL = 'ondergokce2004@gmail.com';

interface CachedCerts {
  certs: Record<string, string>;
  expiresAtMs: number;
}

let certCache: CachedCerts | null = null;

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAtMs > now + 60_000) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('Firebase doğrulama sertifikaları alınamadı.');
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') ?? '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number.parseInt(maxAgeMatch[1], 10) : 3600;

  certCache = {
    certs,
    expiresAtMs: now + Math.max(300, maxAgeSec) * 1000,
  };
  return certs;
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, 'base64');
}

export interface VerifiedTokenPayload {
  uid: string;
  email: string;
  emailVerified: boolean;
  signInProvider: string;
}

export async function verifyFirebaseIdToken(token: string): Promise<VerifiedTokenPayload> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Geçersiz oturum belirteci formatı.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  try {
    header = JSON.parse(base64UrlDecode(headerB64).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
  } catch {
    throw new Error('Oturum belirteci okunamadı. Lütfen yeniden giriş yapın.');
  }
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Desteklenmeyen oturum imzası.');
  }

  const certs = await getGoogleSecureTokenCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Oturum belirteci sertifikası doğrulanamadı.');
  }

  const verifier = createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signatureValid = verifier.verify(certPem, base64UrlDecode(signatureB64));
  if (!signatureValid) {
    throw new Error('Oturum belirteci imzası geçersiz.');
  }

  const payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    firebase?: { sign_in_provider?: string };
  };

  const projectId = firebaseConfig.projectId;
  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) {
    throw new Error('Oturum belirteci bu projeye ait değil.');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Oturum belirteci yayıncısı geçersiz.');
  }
  if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
    throw new Error('Kullanıcı kimliği eksik.');
  }
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Oturum süreniz dolmuş. Lütfen yeniden giriş yapın.');
  }
  if (payload.iat && payload.iat > nowSec + 300) {
    throw new Error('Oturum zaman damgası geçersiz.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : '',
    emailVerified: payload.email_verified === true,
    signInProvider: payload.firebase?.sign_in_provider ?? '',
  };
}

interface FirestoreRestValue {
  stringValue?: string;
  booleanValue?: boolean;
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
}

interface FirestoreRestDoc {
  fields?: Record<string, FirestoreRestValue>;
}

async function fetchOwnUserProfileDoc(
  uid: string,
  idToken: string
): Promise<FirestoreRestDoc | null> {
  const projectId = firebaseConfig.projectId;
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(dbId)}/documents/users/${encodeURIComponent(uid)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error('Kullanıcı yetki bilgisi doğrulanamadı.');
  }
  return (await res.json()) as FirestoreRestDoc;
}

export type TeacherAuthResult =
  | { ok: true; uid: string; email: string; isAdmin: boolean }
  | { ok: false; status: number; message: string };

export async function verifyFirebaseTeacherRequest(request: Request): Promise<TeacherAuthResult> {
  const authHeader = request.headers.get('authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      message: 'Toplu soru aktarımı için önce öğretmen hesabınızla oturum açmalısınız.',
    };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return {
      ok: false,
      status: 401,
      message: 'Oturum belirteci eksik.',
    };
  }

  let verified: VerifiedTokenPayload;
  try {
    verified = await verifyFirebaseIdToken(idToken);
  } catch (err) {
    return {
      ok: false,
      status: 401,
      message: err instanceof Error ? err.message : 'Oturum doğrulanamadı.',
    };
  }

  if (verified.emailVerified && verified.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return { ok: true, uid: verified.uid, email: verified.email, isAdmin: true };
  }

  let userDoc: FirestoreRestDoc | null = null;
  try {
    userDoc = await fetchOwnUserProfileDoc(verified.uid, idToken);
  } catch {
    return {
      ok: false,
      status: 403,
      message: 'Öğretmen yetkiniz doğrulanırken bir bağlantı sorunu oluştu.',
    };
  }

  if (!userDoc || !userDoc.fields) {
    if (verified.emailVerified && verified.signInProvider === 'google.com') {
      return { ok: true, uid: verified.uid, email: verified.email, isAdmin: false };
    }
    return {
      ok: false,
      status: 403,
      message: 'Bu işlem yalnızca onaylı öğretmen hesaplarına açıktır.',
    };
  }

  const role = userDoc.fields.role?.stringValue ?? '';
  if (role !== 'teacher') {
    return {
      ok: false,
      status: 403,
      message: 'Öğrenci hesapları dosya yükleme ve toplu soru aktarımı yapamaz.',
    };
  }

  const approvalStatus = userDoc.fields.approvalStatus?.stringValue;
  if (approvalStatus && approvalStatus !== 'approved') {
    return {
      ok: false,
      status: 403,
      message: 'Toplu soru aktarımı için öğretmen hesabınızın yönetici tarafından onaylanmış olması gerekir.',
    };
  }

  const permsFields = userDoc.fields.teacherPermissions?.mapValue?.fields;
  if (permsFields && permsFields.canAddQuestion?.booleanValue === false) {
    return {
      ok: false,
      status: 403,
      message: 'Hesabınızda soru ekleme / toplu aktarma yetkisi tanımlı değil.',
    };
  }

  return { ok: true, uid: verified.uid, email: verified.email, isAdmin: false };
}
