import Link from 'next/link';
import { AUTH_NAV_LINKS, PRIMARY_NAV_LINKS } from '@/lib/data/navigation';
import { SUBJECTS } from '@/lib/data/subjects';

export default function Footer() {
  return (
    <footer className="bg-[#0B1F3A] text-slate-200 border-t border-[#163157]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand column */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              href="/"
              className="inline-block font-display text-lg font-bold tracking-tight text-white"
            >
              7. Sınıf LGS Dijital Soru Bankası
            </Link>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              7. sınıf öğrencilerinin LGS hazırlık sürecinde beş temel derste
              düzenli, anlaşılır ve müfredat uyumlu çalışması için hazırlanmış
              dijital soru bankası platformu.
            </p>
          </div>

          {/* Site links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Sayfalar</h3>
            <ul className="space-y-2.5">
              {PRIMARY_NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-slate-300 hover:text-white transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Subject links */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Dersler</h3>
            <ul className="space-y-2.5">
              {SUBJECTS.map((subject) => (
                <li key={subject.id}>
                  <Link
                    href={subject.href}
                    className="text-sm text-slate-300 hover:text-white transition-colors"
                  >
                    {subject.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Role access */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Platform Girişi</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Öğrenci ve öğretmen hesapları için ilgili giriş sayfasından devam
              edebilirsiniz.
            </p>
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 pt-1">
              <Link
                href={AUTH_NAV_LINKS.studentLogin.href}
                className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-[#0B1F3A] bg-white rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                {AUTH_NAV_LINKS.studentLogin.label}
              </Link>
              <Link
                href={AUTH_NAV_LINKS.teacherLogin.href}
                className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white border border-slate-500 rounded-lg hover:border-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {AUTH_NAV_LINKS.teacherLogin.label}
              </Link>
              <Link
                href="/yonetici-girisi"
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap"
              >
                Yönetici Girişi
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#1C3860] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>© 2026 7. Sınıf LGS Dijital Soru Bankası. Tüm hakları saklıdır.</p>
          <p>Öğrenci ve Öğretmen Eğitim Platformu</p>
        </div>
      </div>
    </footer>
  );
}
