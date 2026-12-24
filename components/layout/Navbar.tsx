'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { AUTH_NAV_LINKS, PRIMARY_NAV_LINKS } from '@/lib/data/navigation';
import { useFirebase } from '@/components/providers/FirebaseProvider';

export default function Navbar() {
  const pathname = usePathname();
  const { authReady, isStudent, hasTeacherAccess } = useFirebase();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const studentAction =
    authReady && isStudent
      ? { label: 'Öğrenci Paneli', href: '/ogrenci-paneli' }
      : AUTH_NAV_LINKS.studentLogin;

  const teacherAction =
    authReady && hasTeacherAccess
      ? { label: 'Öğretmen Paneli', href: '/ogretmen-paneli' }
      : AUTH_NAV_LINKS.teacherLogin;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[72px] flex items-center justify-between gap-4 lg:gap-6">
        {/* Zone 1: Brand wordmark (single line) */}
        <Link
          href="/"
          className="font-display text-[17px] font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] rounded-sm"
        >
          7. Sınıf LGS
        </Link>

        {/* Zone 2: Primary navigation links */}
        <nav
          aria-label="Ana Menü"
          className="hidden lg:flex items-center gap-5 xl:gap-7"
        >
          {PRIMARY_NAV_LINKS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] rounded-sm ${
                  active
                    ? 'text-[#0B1F3A]'
                    : 'text-slate-600 hover:text-[#1D4ED8]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[22px] lg:-bottom-[25px] h-[2px] bg-[#1D4ED8]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Role login actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <Link
            href={teacherAction.href}
            className="px-3.5 py-2 text-[13px] font-semibold text-[#0B1F3A] border border-slate-300 rounded-lg hover:border-[#0B1F3A] hover:bg-slate-50 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {teacherAction.label}
          </Link>
          <Link
            href={studentAction.href}
            className="px-4 py-2 text-[13px] font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#1D4ED8] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {studentAction.label}
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#0B1F3A] hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Responsive mobile drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden bg-white border-b border-slate-200 shadow-lg"
          >
            <nav
              aria-label="Mobil Menü"
              className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-1"
            >
              {PRIMARY_NAV_LINKS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-3 rounded-lg text-[15px] font-medium transition-colors min-h-[44px] flex items-center ${
                      active
                        ? 'bg-[#EFF4FF] text-[#1D4ED8]'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="pt-3 mt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  href={teacherAction.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 text-[14px] font-semibold text-[#0B1F3A] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  {teacherAction.label}
                </Link>
                <Link
                  href={studentAction.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 text-[14px] font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                >
                  {studentAction.label}
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
