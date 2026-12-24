'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
} from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { LIMITS } from '@/lib/firebase/schema-constants';
import {
  mapAuthErrorMessage,
  registerStudentAccount,
  sendStudentPasswordReset,
  signInStudentAccount,
} from '@/lib/firebase/student-auth-service';
import { DEFAULT_CLASS_OPTIONS } from '@/lib/data/next-gen';

type AuthMode = 'login' | 'register' | 'forgot';

export default function StudentAuthCard() {
  const router = useRouter();
  const { authReady, isStudent, hasTeacherAccess, refreshProfile } = useFirebase();

  const [mode, setMode] = useState<AuthMode>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [className, setClassName] = useState<string>('7-A');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && isStudent) {
      router.replace('/ogrenci-paneli');
    }
  }, [authReady, isStudent, router]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setSuccess(null);
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (password.length < LIMITS.PASSWORD_MIN) {
      setError(`Şifre en az ${LIMITS.PASSWORD_MIN} karakter olmalıdır.`);
      return;
    }

    setLoading(true);
    try {
      const result = await signInStudentAccount(cleanEmail, password);
      const refreshed = await refreshProfile();
      const effectiveRole = refreshed?.role ?? result.profile?.role ?? 'student';
      if (effectiveRole === 'student') {
        router.push('/ogrenci-paneli');
      } else {
        setSuccess('Giriş yapıldı. Öğretmen hesabınızla devam etmek için Öğretmen Panelini kullanabilirsiniz.');
      }
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanEmail = email.trim();

    if (cleanFirst.length < 2) {
      setError('Lütfen adınızı girin (en az 2 karakter).');
      return;
    }
    if (cleanLast.length < 2) {
      setError('Lütfen soyadınızı girin (en az 2 karakter).');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (password.length < LIMITS.PASSWORD_MIN) {
      setError(`Şifre en az ${LIMITS.PASSWORD_MIN} karakter olmalıdır.`);
      return;
    }
    if (password !== confirmPassword) {
      setError('Şifre ve şifre tekrarı birbiriyle eşleşmiyor.');
      return;
    }

    setLoading(true);
    try {
      await registerStudentAccount({
        firstName: cleanFirst,
        lastName: cleanLast,
        className,
        email: cleanEmail,
        password,
      });
      await refreshProfile();
      router.push('/ogrenci-paneli');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Lütfen şifre sıfırlama bağlantısı gönderilecek geçerli bir e-posta adresi girin.');
      return;
    }

    setLoading(true);
    try {
      await sendStudentPasswordReset(cleanEmail);
      setSuccess(
        'Eğer bu e-posta adresine kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderildi. Lütfen gelen kutunuzu ve spam klasörünüzü kontrol edin.'
      );
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#F6F8FC]">
      <div className="max-w-lg mx-auto px-4 sm:px-6">
        <div className="p-7 sm:p-9 rounded-2xl bg-white border border-slate-200/90 shadow-[0_10px_30px_-18px_rgba(11,31,58,0.18)]">
          <div className="w-12 h-12 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center">
            {mode === 'forgot' ? (
              <KeyRound className="w-6 h-6" aria-hidden="true" />
            ) : (
              <BookOpen className="w-6 h-6" aria-hidden="true" />
            )}
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-[#0B1F3A]">
            {mode === 'login' && 'Öğrenci Girişi'}
            {mode === 'register' && 'Öğrenci Hesabı Oluştur'}
            {mode === 'forgot' && 'Şifremi Unuttum'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {mode === 'login' &&
              'E-posta ve şifrenizle giriş yaparak LGS soru bankasına ve yayınlanan testlere ulaşın.'}
            {mode === 'register' &&
              'Ücretsiz öğrenci hesabınızı oluşturun. Kayıt sonrasında hesabınız öğrenci (student) yetkisiyle tanımlanır.'}
            {mode === 'forgot' &&
              'Kayıtlı e-posta adresinizi girin; şifrenizi yenilemeniz için size bağlantı gönderelim.'}
          </p>

          {authReady && hasTeacherAccess && (
            <div
              role="status"
              className="mt-5 flex flex-col gap-2 text-sm text-[#0B1F3A] bg-[#EFF4FF] border border-[#BFDBFE] rounded-xl px-4 py-3"
            >
              <span>Şu anda öğretmen hesabıyla oturum açtınız.</span>
              <Link href="/ogretmen-paneli" className="font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] self-start">
                Öğretmen Paneline Git
              </Link>
            </div>
          )}

          {mode !== 'forgot' && (
            <div
              role="tablist"
              aria-label="Öğrenci hesap işlemi"
              className="mt-6 grid grid-cols-2 p-1 rounded-xl bg-slate-100"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`min-h-[40px] px-3 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Giriş Yap
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`min-h-[40px] px-3 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Kayıt Ol
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="student-login-email" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  E-posta Adresi
                </label>
                <input
                  id="student-login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@ogrenci.com"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="student-login-password" className="block text-sm font-medium text-[#0B1F3A]">
                    Şifre
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                  >
                    Şifremi Unuttum
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="student-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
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

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>Giriş Yap</span>
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="mt-6 space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="student-first-name" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                    Ad
                  </label>
                  <input
                    id="student-first-name"
                    type="text"
                    autoComplete="given-name"
                    maxLength={LIMITS.FIRST_NAME_MAX}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Örn. Zeynep"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label htmlFor="student-last-name" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                    Soyad
                  </label>
                  <input
                    id="student-last-name"
                    type="text"
                    autoComplete="family-name"
                    maxLength={LIMITS.LAST_NAME_MAX}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Örn. Yılmaz"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="student-reg-class" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Sınıf / Şube
                </label>
                <select
                  id="student-reg-class"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                >
                  {DEFAULT_CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="student-reg-email" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  E-posta Adresi
                </label>
                <input
                  id="student-reg-email"
                  type="email"
                  autoComplete="email"
                  maxLength={LIMITS.EMAIL_MAX}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@ogrenci.com"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label htmlFor="student-reg-password" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Şifre
                </label>
                <div className="relative">
                  <input
                    id="student-reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={`En az ${LIMITS.PASSWORD_MIN} karakter`}
                    className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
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

              <div>
                <label htmlFor="student-reg-password-confirm" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  Şifre Tekrarı
                </label>
                <input
                  id="student-reg-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Şifrenizi tekrar girin"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <p className="text-xs text-slate-600 bg-[#F8FAFD] border border-slate-200/80 rounded-lg px-3.5 py-2.5 leading-relaxed">
                Kayıt tamamlandıktan sonra sisteme erişebilmek için yöneticinizden alacağınız <strong>Kullanım Kodu</strong>&apos;nu bir kez girmeniz yeterlidir.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>Öğrenci Hesabını Oluştur</span>
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="student-reset-email" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                  E-posta Adresi
                </label>
                <input
                  id="student-reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@ogrenci.com"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Mail className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Sıfırlama Bağlantısı Gönder</span>
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full min-h-[40px] text-sm font-medium text-slate-600 hover:text-[#0B1F3A]"
              >
                Giriş ekranına dön
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-sm">
            <Link href="/" className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#0B1F3A]">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Ana Sayfaya Dön</span>
            </Link>
            <Link href="/ogretmen-girisi" className="font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]">
              Öğretmen Girişi
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
