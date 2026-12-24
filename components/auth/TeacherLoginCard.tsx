'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  LogIn,
  Mail,
  UserPlus,
} from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import AdminPasswordForm from './AdminPasswordForm';
import {
  mapAuthErrorMessage,
  registerTeacherAccount,
  sendStudentPasswordReset,
  signInTeacherAccount,
} from '@/lib/firebase/student-auth-service';
import { LIMITS } from '@/lib/firebase/schema-constants';

type LoginTab = 'google' | 'email' | 'admin';
type EmailSubMode = 'signin' | 'signup' | 'reset';

const BRANCH_OPTIONS = [
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'İngilizce',
  'Din Kültürü ve Ahlak Bilgisi',
  'Diğer',
];

export default function TeacherLoginCard() {
  const router = useRouter();
  const { signInWithGoogle, refreshProfile, signOutAll } = useFirebase();

  const [tab, setTab] = useState<LoginTab>('google');
  const [emailMode, setEmailMode] = useState<EmailSubMode>('signin');

  // Google state
  const [googleBusy, setGoogleBusy] = useState(false);

  // Email/Password teacher state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [branch, setBranch] = useState(BRANCH_OPTIONS[0]);
  const [schoolName, setSchoolName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);

  const clearMessages = () => {
    setError(null);
    setInfo(null);
    setPendingNotice(null);
  };

  const handleGoogleSignIn = async () => {
    clearMessages();
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
      router.push('/ogretmen-paneli');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Google giriş penceresi kapatıldı. Lütfen tekrar deneyin.');
      } else {
        setError(mapAuthErrorMessage(err));
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleTeacherEmailSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearMessages();

    if (emailMode === 'reset') {
      if (!email.trim()) {
        setError('Lütfen şifre sıfırlama bağlantısı için e-posta adresinizi girin.');
        return;
      }
      setEmailBusy(true);
      try {
        await sendStudentPasswordReset(email);
        setInfo(
          'Eğer bu e-posta adresine kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderildi. Gelen kutunuzu ve spam klasörünü kontrol edin.'
        );
      } catch (err) {
        setError(mapAuthErrorMessage(err));
      } finally {
        setEmailBusy(false);
      }
      return;
    }

    if (emailMode === 'signup') {
      if (!firstName.trim() || !lastName.trim()) {
        setError('Lütfen ad ve soyad alanlarını eksiksiz doldurun.');
        return;
      }
      if (!email.trim()) {
        setError('Lütfen geçerli bir e-posta adresi girin.');
        return;
      }
      if (password.length < LIMITS.PASSWORD_MIN) {
        setError(`Şifre en az ${LIMITS.PASSWORD_MIN} karakter olmalıdır.`);
        return;
      }
      if (password !== passwordConfirm) {
        setError('Girilen şifreler birbiriyle eşleşmiyor.');
        return;
      }

      setEmailBusy(true);
      try {
        await registerTeacherAccount({
          firstName,
          lastName,
          branch,
          schoolName,
          email,
          password,
        });
        await refreshProfile();
        setPendingNotice(
          'Öğretmen kaydınız başarıyla alındı. Sisteme giriş yapabilmeniz için yönetici onayı beklenmektedir. Yönetici hesabınızı onayladıktan sonra aynı e-posta ve şifre ile giriş yapabilirsiniz.'
        );
        setPassword('');
        setPasswordConfirm('');
      } catch (err) {
        setError(mapAuthErrorMessage(err));
      } finally {
        setEmailBusy(false);
      }
      return;
    }

    // Sign in
    if (!email.trim() || !password) {
      setError('Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }
    setEmailBusy(true);
    try {
      const { profile } = await signInTeacherAccount(email, password);
      if (profile?.role === 'student') {
        await signOutAll();
        setError('Bu hesap bir öğrenci hesabıdır. Lütfen öğrenci girişi sayfasını kullanın.');
        return;
      }
      await refreshProfile();
      if (profile?.approvalStatus === 'pending') {
        setPendingNotice(
          'Öğretmen hesabınız henüz yönetici tarafından onaylanmamış. Onaylandıktan sonra öğretmen panelini kullanabilirsiniz.'
        );
        return;
      }
      if (profile?.approvalStatus === 'rejected') {
        setError('Öğretmenlik başvurunuz yönetici tarafından reddedildi. Lütfen okul yöneticinizle iletişime geçin.');
        return;
      }
      if (profile?.approvalStatus === 'suspended') {
        setError('Öğretmen hesabınız askıya alınmıştır. Lütfen yöneticiyle iletişime geçin.');
        return;
      }
      router.push('/ogretmen-paneli');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setEmailBusy(false);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
      <div className="p-6 sm:p-8 border-b border-slate-100 bg-[#F8FAFD]">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
          <GraduationCap className="w-4 h-4" aria-hidden="true" />
          <span>Öğretmen ve Yönetici Portalı</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#0B1F3A]">
          Öğretmen Girişi
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Google hesabınızla hızlıca giriş yapabilir, e-posta ile öğretmen kaydı oluşturabilir veya yönetici paneline erişebilirsiniz.
        </p>
      </div>

      {/* Sekmeler */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-white" role="tablist" aria-label="Giriş yöntemi">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'google'}
          onClick={() => {
            setTab('google');
            clearMessages();
          }}
          className={`min-h-[48px] px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
            tab === 'google'
              ? 'border-[#1D4ED8] text-[#1D4ED8] bg-blue-50/40'
              : 'border-transparent text-slate-500 hover:text-[#0B1F3A]'
          }`}
        >
          Google ile Giriş
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'email'}
          onClick={() => {
            setTab('email');
            clearMessages();
          }}
          className={`min-h-[48px] px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
            tab === 'email'
              ? 'border-[#1D4ED8] text-[#1D4ED8] bg-blue-50/40'
              : 'border-transparent text-slate-500 hover:text-[#0B1F3A]'
          }`}
        >
          E-posta / Kayıt
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'admin'}
          onClick={() => {
            setTab('admin');
            clearMessages();
          }}
          className={`min-h-[48px] px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
            tab === 'admin'
              ? 'border-[#1D4ED8] text-[#1D4ED8] bg-blue-50/40'
              : 'border-transparent text-slate-500 hover:text-[#0B1F3A]'
          }`}
        >
          Yönetici
        </button>
      </div>

      <div className="p-6 sm:p-8 space-y-5">
        {pendingNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-950"
          >
            <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold">Yönetici Onayı Bekleniyor</p>
              <p className="text-xs leading-relaxed text-amber-900">{pendingNotice}</p>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div
            role="status"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        {tab === 'google' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-sm text-slate-600 leading-relaxed">
              Okul veya kişisel Google hesabınızla tek tıkla öğretmen paneline bağlanabilirsiniz. Sistem yöneticisi hesabı da Google ile doğrulandığında tüm yönetim sekmeleri otomatik olarak açılır.
            </div>
            <button
              type="button"
              disabled={googleBusy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full inline-flex items-center justify-center gap-2.5 min-h-[48px] px-5 py-3 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
            >
              {googleBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogIn className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{googleBusy ? 'Google Bağlanıyor...' : 'Google ile Öğretmen Girişi Yap'}</span>
            </button>
          </div>
        )}

        {tab === 'email' && (
          <form onSubmit={handleTeacherEmailSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 gap-1">
              <button
                type="button"
                onClick={() => {
                  setEmailMode('signin');
                  clearMessages();
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  emailMode === 'signin'
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Giriş Yap
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmailMode('signup');
                  clearMessages();
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  emailMode === 'signup'
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Öğretmen Kaydı
              </button>
            </div>

            {emailMode === 'signup' && (
              <>
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-[#0B1F3A] leading-relaxed">
                  Kendi oluşturduğunuz öğretmen hesabı <strong>onay bekliyor</strong> durumunda açılır. Yönetici onay verdikten sonra sisteme erişebilirsiniz.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="t-first" className="block text-xs font-semibold text-slate-600 mb-1">
                      Ad <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="t-first"
                      type="text"
                      required
                      maxLength={LIMITS.FIRST_NAME_MAX}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                      placeholder="Örn. Ayşe"
                    />
                  </div>
                  <div>
                    <label htmlFor="t-last" className="block text-xs font-semibold text-slate-600 mb-1">
                      Soyad <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="t-last"
                      type="text"
                      required
                      maxLength={LIMITS.LAST_NAME_MAX}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                      placeholder="Örn. Yılmaz"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="t-branch" className="block text-xs font-semibold text-slate-600 mb-1">
                      Branş
                    </label>
                    <select
                      id="t-branch"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                    >
                      {BRANCH_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="t-school" className="block text-xs font-semibold text-slate-600 mb-1">
                      Okul Adı (İsteğe bağlı)
                    </label>
                    <input
                      id="t-school"
                      type="text"
                      maxLength={LIMITS.SCHOOL_NAME_MAX}
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                      placeholder="Ortaokul adı"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="t-email" className="block text-xs font-semibold text-slate-600 mb-1">
                E-posta Adresi <span className="text-red-600">*</span>
              </label>
              <input
                id="t-email"
                type="email"
                required
                autoComplete="email"
                maxLength={LIMITS.EMAIL_MAX}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                placeholder="ogretmen@okul.k12.tr"
              />
            </div>

            {emailMode !== 'reset' && (
              <div>
                <label htmlFor="t-pass" className="block text-xs font-semibold text-slate-600 mb-1">
                  Şifre <span className="text-red-600">*</span>
                </label>
                <input
                  id="t-pass"
                  type="password"
                  required
                  autoComplete={emailMode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                  placeholder={emailMode === 'signup' ? `En az ${LIMITS.PASSWORD_MIN} karakter` : '••••••••'}
                />
              </div>
            )}

            {emailMode === 'signup' && (
              <div>
                <label htmlFor="t-pass-confirm" className="block text-xs font-semibold text-slate-600 mb-1">
                  Şifre Tekrarı <span className="text-red-600">*</span>
                </label>
                <input
                  id="t-pass-confirm"
                  type="password"
                  required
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
              disabled={emailBusy}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
            >
              {emailBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : emailMode === 'signup' ? (
                <UserPlus className="w-4 h-4" aria-hidden="true" />
              ) : emailMode === 'reset' ? (
                <Mail className="w-4 h-4" aria-hidden="true" />
              ) : (
                <LogIn className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {emailMode === 'signup'
                  ? 'Kaydı Tamamla ve Onay İste'
                  : emailMode === 'reset'
                  ? 'Sıfırlama Bağlantısı Gönder'
                  : 'E-posta ile Giriş Yap'}
              </span>
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              {emailMode === 'reset' ? (
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode('signin');
                    clearMessages();
                  }}
                  className="font-semibold text-[#1D4ED8] hover:underline"
                >
                  Giriş ekranına dön
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode('reset');
                    clearMessages();
                  }}
                  className="font-semibold text-[#1D4ED8] hover:underline"
                >
                  Şifremi unuttum
                </button>
              )}
            </div>
          </form>
        )}

        {tab === 'admin' && <AdminPasswordForm compact />}

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          Öğrenci hesabınızla giriş yapmak için{' '}
          <Link href="/ogrenci-girisi" className="font-semibold text-[#1D4ED8] hover:underline">
            Öğrenci Girişi
          </Link>{' '}
          sayfasına geçin.
        </div>
      </div>
    </div>
  );
}
