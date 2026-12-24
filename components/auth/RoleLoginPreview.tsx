'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookMarked, GraduationCap, Info } from 'lucide-react';
import { UserRole } from '@/lib/types';

interface RoleLoginPreviewProps {
  role: UserRole;
}

export default function RoleLoginPreview({ role }: RoleLoginPreviewProps) {
  const isTeacher = role === UserRole.TEACHER;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }

    if (password.trim().length < 6) {
      setError('Şifre alanı en az 6 karakter olmalıdır.');
      return;
    }

    setError(null);
    setNotice(
      'Bu aşamada giriş arayüzü ve Firebase bağlantı altyapısı hazırlanmıştır. Canlı hesap doğrulaması bir sonraki aşamada etkinleştirilecektir.'
    );
  };

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#F6F8FC]">
      <div className="max-w-lg mx-auto px-4 sm:px-6">
        <div className="p-7 sm:p-9 rounded-2xl bg-white border border-slate-200/90 shadow-[0_8px_24px_-16px_rgba(11,31,58,0.16)]">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              isTeacher
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-[#EFF4FF] text-[#1D4ED8]'
            }`}
          >
            {isTeacher ? (
              <GraduationCap className="w-6 h-6" aria-hidden="true" />
            ) : (
              <BookMarked className="w-6 h-6" aria-hidden="true" />
            )}
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-[#0B1F3A]">
            {isTeacher ? 'Öğretmen Girişi' : 'Öğrenci Girişi'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {isTeacher
              ? 'Test oluşturma, soru ekleme ve sınıf başarı takibi için öğretmen hesabınızla giriş yapın.'
              : 'Ders testlerini çözmek, yeni nesil soruları görmek ve gelişiminizi izlemek için giriş yapın.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor={`${role}-email`}
                className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
              >
                E-posta Adresi
              </label>
              <input
                id={`${role}-email`}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isTeacher ? 'ogretmen@okul.edu.tr' : 'ogrenci@okul.edu.tr'}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <div>
              <label
                htmlFor={`${role}-password`}
                className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
              >
                Şifre
              </label>
              <input
                id={`${role}-password`}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
              >
                {error}
              </p>
            )}

            {notice && (
              <div
                role="status"
                className="flex items-start gap-2.5 text-sm text-[#0B1F3A] bg-[#EFF4FF] border border-[#BFDBFE] rounded-lg px-3.5 py-3 leading-relaxed"
              >
                <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            <button
              type="submit"
              className={`w-full min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors duration-150 ${
                isTeacher
                  ? 'bg-[#0B1F3A] hover:bg-[#17325C]'
                  : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
              }`}
            >
              {isTeacher ? 'Öğretmen Olarak Giriş Yap' : 'Öğrenci Olarak Giriş Yap'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#0B1F3A] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Ana Sayfaya Dön</span>
            </Link>

            <Link
              href={isTeacher ? '/ogrenci-girisi' : '/ogretmen-girisi'}
              className="font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors"
            >
              {isTeacher ? 'Öğrenci Girişi' : 'Öğretmen Girişi'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
