import crypto from 'node:crypto';

interface StoredAdminCredential {
  username: string;
  salt: string;
  passwordHash: string;
  claimedAt: string;
}

interface GlobalAdminState {
  __lgsAdminSessionSecret?: string;
  __lgsAdminClaim?: StoredAdminCredential;
}

const globalState = globalThis as unknown as GlobalAdminState;

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  if (!globalState.__lgsAdminSessionSecret) {
    globalState.__lgsAdminSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalState.__lgsAdminSessionSecret;
}

function hashPasswordScrypt(password: string, salt: string): Buffer {
  return crypto.scryptSync(password, salt, 64);
}

function safeEqualStrings(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) {
    const dummy = Buffer.alloc(bBuf.length);
    crypto.timingSafeEqual(dummy, bBuf);
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function getAdminAuthStatus(): {
  configuredViaEnv: boolean;
  claimed: boolean;
  needsSetup: boolean;
} {
  const envUser = process.env.ADMIN_USERNAME?.trim() ?? '';
  const envPass = process.env.ADMIN_PASSWORD ?? '';
  const configuredViaEnv = envUser.length > 0 && envPass.length > 0;
  const claimed = Boolean(globalState.__lgsAdminClaim);
  return {
    configuredViaEnv,
    claimed,
    needsSetup: !configuredViaEnv && !claimed,
  };
}

export function claimInitialAdminCredentials(
  username: string,
  password: string
): { ok: boolean; error?: string } {
  const status = getAdminAuthStatus();
  if (status.configuredViaEnv) {
    return { ok: false, error: 'Yönetici bilgileri sunucu ortam değişkenleri üzerinden tanımlanmıştır.' };
  }
  if (status.claimed) {
    return { ok: false, error: 'İlk yönetici hesabı daha önce oluşturulmuş ve kilitlenmiştir.' };
  }
  const cleanUser = username.trim();
  if (cleanUser.length < 3 || cleanUser.length > 64) {
    return { ok: false, error: 'Kullanıcı adı 3 ile 64 karakter arasında olmalıdır.' };
  }
  if (password.length < 6 || password.length > 128) {
    return { ok: false, error: 'Şifre en az 6 karakter olmalıdır.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasswordScrypt(password, salt).toString('hex');
  globalState.__lgsAdminClaim = {
    username: cleanUser,
    salt,
    passwordHash: hash,
    claimedAt: new Date().toISOString(),
  };
  return { ok: true };
}

export function verifyAdminCredentials(
  username: string,
  password: string
): { valid: boolean; username?: string; source?: 'env' | 'claimed' } {
  const cleanUser = username.trim();
  if (!cleanUser || !password) return { valid: false };
  const envUser = process.env.ADMIN_USERNAME?.trim() ?? '';
  const envPass = process.env.ADMIN_PASSWORD ?? '';
  if (envUser.length > 0 && envPass.length > 0) {
    const userOk = safeEqualStrings(cleanUser, envUser);
    const passOk = safeEqualStrings(password, envPass);
    if (userOk && passOk) return { valid: true, username: envUser, source: 'env' };
    return { valid: false };
  }
  const claimed = globalState.__lgsAdminClaim;
  if (!claimed) return { valid: false };
  const userOk = safeEqualStrings(cleanUser, claimed.username);
  const candidateHash = hashPasswordScrypt(password, claimed.salt);
  const storedHash = Buffer.from(claimed.passwordHash, 'hex');
  const passOk =
    candidateHash.length === storedHash.length &&
    crypto.timingSafeEqual(candidateHash, storedHash);
  if (userOk && passOk) return { valid: true, username: claimed.username, source: 'claimed' };
  return { valid: false };
}

export interface AdminTokenPayload {
  sub: string;
  role: 'super_admin';
  source: 'env' | 'claimed';
  exp: number;
}

export function issueAdminToken(username: string, source: 'env' | 'claimed'): string {
  const payload: AdminTokenPayload = {
    sub: username,
    role: 'super_admin',
    source,
    exp: Date.now() + 8 * 60 * 60 * 1000,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, signature] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encodedPayload)
      .digest('base64url');
    if (!safeEqualStrings(signature, expectedSig)) return null;
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as AdminTokenPayload;
    if (!decoded || decoded.role !== 'super_admin' || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token.trim();
}
