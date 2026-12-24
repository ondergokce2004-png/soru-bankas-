import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import AdminPasswordForm from '@/components/auth/AdminPasswordForm';

export const metadata = {
  title: 'Yönetici Girişi | 7. Sınıf LGS Dijital Soru Bankası',
  description: 'Yönetici kullanıcı adı ve şifresi ile yönetim paneline giriş veya ilk yönetici şifresi kurulumu.',
};

export default function YoneticiGirisiPage() {
  return (
    <main className="min-h-[calc(100vh-160px)] bg-[#F6F8FC] py-12 sm:py-16 lg:py-20 px-4">
      <div className="max-w-lg mx-auto rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-100 bg-[#0B1F3A] text-white space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-200">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Yönetim Portalı</span>
          </div>
          <h1 className="font-display text-2xl font-bold">Yönetici Girişi</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Öğretmen girişi kullanmadan doğrudan yönetici kullanıcı adı ve şifrenizle yönetim paneline erişebilirsiniz.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <AdminPasswordForm />

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <Link href="/" className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#0B1F3A]">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Ana Sayfaya Dön</span>
            </Link>
            <Link href="/ogretmen-girisi" className="font-semibold text-[#1D4ED8] hover:underline">
              Öğretmen Girişi
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
