'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { readJsonSafely } from '@/lib/http/safe-json';

interface AdminStatusResponse {
  configuredViaEnv: boolean;
  claimed: boolean;
  needsSetup: boolean;
}

interface AdminPasswordFormProps {
  compact?: boolean;
}

export default function AdminPasswordForm({ compact = false }: AdminPasswordFormProps) {
  const router = useRouter();
  const { setAdminSession } = useFirebase();

  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [configuredViaEnv, setConfiguredViaEnv] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/admin-auth/status', { cache: 'no-store' })
      .then((res) => readJsonSafely<AdminStatusResponse>(res))
      .then((data) => {
        if (!active) return;
        setNeedsSetup(Boolean(data.needsSetup));
        setConfiguredViaEnv(Boolean(data.configuredViaEnv));
      })
      .catch(() => {
        if (!active) return;
        setNeedsSetup(false);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanUser = username.trim();
    if (cleanUser.length < 3) {
      setError('Kullanıcı adı en az 3 karakter olmalıdır.');
      return;
    }
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (needsSetup && password !== passwordConfirm) {
      setError('Girilen şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin-auth/setup' : '/api/admin-auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password }),
      });
      const data = await readJsonSafely<{
        ok?: boolean;
        error?: string;
        token?: string;
        username?: string;
        role?: 'super_admin';
        source?: 'env' | 'claimed';
      }>(res);

      if (!res.ok || !data.token) {
        setError(data.error || (needsSetup ? 'Yönetici hesabı oluşturulamadı.' : 'Kullanıcı adı veya şifre hatalı.'));
        return;
      }

      setAdminSession({
        token: data.token,
        username: data.username || cleanUser,
        role: data.role || 'super_admin',
        source: data.source || (needsSetup ? 'claimed' : 'env'),
      });
      setSuccess(needsSetup ? 'Yönetici şifreniz oluşturuldu. Panele yönlendiriliyorsunuz...' : 'Giriş başarılı. Panele yönlendiriliyorsunuz...');
      router.push('/ogretmen-paneli');
    } catch {
      setError('Sunucu bağlantısı kurulamadı. Lütfen tekrar deneyin.');
    } finally {
      setBusy(false);
    }
  };

  if (statusLoading) {
    return (
      <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        <span>Yönetici giriş durumu kontrol ediliyor...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div
        className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
          needsSetup
            ? 'bg-amber-50 border-amber-200 text-amber-950'
            : 'bg-[#F8FAFD] border-slate-200/80 text-slate-600'
        }`}
      >
        <ShieldCheck
          className={`w-4 h-4 shrink-0 mt-0.5 ${needsSetup ? 'text-amber-700' : 'text-[#1D4ED8]'}`}
          aria-hidden="true"
        />
        <div className="space-y-1">
          {needsSetup ? (
            <>
              <p className="font-bold">Henüz yönetici şifresi tanımlanmamış</p>
              <p>
                İlk kurulum olarak aşağıdan kendi yönetici kullanıcı adınızı ve şifrenizi belirleyip hemen giriş yapabilirsiniz.
                Sunucu yeniden başlatıldığında silinmemesi için ortam değişkenlerine <code className="font-mono bg-amber-100/80 px-1 rounded">ADMIN_USERNAME</code> ve <code className="font-mono bg-amber-100/80 px-1 rounded">ADMIN_PASSWORD</code> ekleyebilirsiniz.
              </p>
            </>
          ) : (
            <p>
              {configuredViaEnv
                ? 'Sunucu üzerinde tanımlı yönetici kullanıcı adı ve şifrenizle giriş yapın.'
                : 'Oluşturduğunuz yönetici kullanıcı adı ve şifrenizle giriş yapın.'}{' '}
              Not: Canlı veritabanında kullanıcı, kod ve demo düzenlemeleri için panel içinde yetkili Google yönetici hesabını da bağlamanız gerekir.
            </p>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-900"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <div>
        <label htmlFor={compact ? 'adm-tab-user' : 'adm-page-user'} className="block text-xs font-semibold text-slate-600 mb-1">
          Yönetici Kullanıcı Adı
        </label>
        <input
          id={compact ? 'adm-tab-user' : 'adm-page-user'}
          type="text"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
          placeholder={needsSetup ? 'Örn. yonetici' : 'Kullanıcı adınız'}
        />
      </div>

      <div>
        <label htmlFor={compact ? 'adm-tab-pass' : 'adm-page-pass'} className="block text-xs font-semibold text-slate-600 mb-1">
          Yönetici Şifresi
        </label>
        <div className="relative">
          <input
            id={compact ? 'adm-tab-pass' : 'adm-page-pass'}
            type={showPassword ? 'text' : 'password'}
            autoComplete={needsSetup ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full min-h-[44px] pl-3.5 pr-11 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            placeholder={needsSetup ? 'En az 6 karakter' : '••••••••'}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:text-[#0B1F3A]"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {needsSetup && (
        <div>
          <label htmlFor={compact ? 'adm-tab-pass2' : 'adm-page-pass2'} className="block text-xs font-semibold text-slate-600 mb-1">
            Yönetici Şifresi (Tekrar)
          </label>
          <input
            id={compact ? 'adm-tab-pass2' : 'adm-page-pass2'}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            placeholder="Şifrenizi tekrar girin"
          />
        </div>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
      >
        {busy ? (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        ) : needsSetup ? (
          <UserPlus className="w-4 h-4" aria-hidden="true" />
        ) : (
          <KeyRound className="w-4 h-4" aria-hidden="true" />
        )}
        <span>
          {busy
            ? 'İşleniyor...'
            : needsSetup
            ? 'İlk Yönetici Şifresini Oluştur ve Giriş Yap'
            : 'Yönetici Girişi Yap'}
        </span>
      </button>
    </form>
  );
}
