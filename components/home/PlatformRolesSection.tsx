import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookMarked, GraduationCap } from 'lucide-react';
import classroomSpaceImage from '@/src/assets/images/platform_classroom_space_1797920586417.jpg';
import { AUTH_NAV_LINKS } from '@/lib/data/navigation';
import MotionReveal from '@/components/ui/MotionReveal';

export default function PlatformRolesSection() {
  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#F6F8FC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <MotionReveal className="max-w-2xl mb-10 lg:mb-12">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#0B1F3A] text-balance">
            Öğrenci ve Öğretmen İçin Ayrı Çalışma Alanları
          </h2>
          <p className="mt-2.5 text-[15px] sm:text-base text-slate-600 leading-relaxed">
            Platform, öğrencinin bireysel çalışma temposuna ve öğretmenin sınıf
            içi test hazırlama ihtiyaçlarına göre iki ayrı kullanıcı yapısıyla
            kurulmuştur.
          </p>
        </MotionReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Student Role Card */}
          <MotionReveal className="lg:col-span-6 flex flex-col p-7 sm:p-8 rounded-2xl bg-white border border-slate-200/90">
            <div className="w-11 h-11 rounded-xl bg-[#EFF4FF] text-[#1D4ED8] flex items-center justify-center">
              <BookMarked className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-[#0B1F3A]">
              Öğrenci Girişi
            </h3>
            <p className="mt-2 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              Beş derste konu bazlı ve yeni nesil soruları çöz, ilerlemeni takip
              et ve eksik olduğun üniteleri kolayca belirle.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-700 flex-1">
              <li>— Ders ve ünite seçerek aşamalı soru çözümü</li>
              <li>— Yeni nesil paragraf, tablo ve yorum soruları</li>
              <li>— Konu bazında doğru ve yanlış analizi</li>
            </ul>
            <div className="mt-7 pt-5 border-t border-slate-100">
              <Link
                href={AUTH_NAV_LINKS.studentLogin.href}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
              >
                <span>Öğrenci Paneline Geç</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </MotionReveal>

          {/* Teacher Role Card */}
          <MotionReveal
            delay={0.06}
            className="lg:col-span-6 flex flex-col p-7 sm:p-8 rounded-2xl bg-[#0B1F3A] text-white border border-[#163157]"
          >
            <div className="w-11 h-11 rounded-xl bg-white/10 text-blue-200 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-white">
              Öğretmen Girişi
            </h3>
            <p className="mt-2 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
              Müfredata uygun sorularla özel testler oluştur, öğrencilerinin
              başarı durumlarını takip et ve konu tekrarlarını planla.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-200 flex-1">
              <li>— Ders ve zorluk düzeyine göre hızlı test hazırlama</li>
              <li>— Sınıf ve öğrenci bazlı performans takibi</li>
              <li>— Soru bankasına düzenli içerik ekleme altyapısı</li>
            </ul>
            <div className="mt-7 pt-5 border-t border-white/15">
              <Link
                href={AUTH_NAV_LINKS.teacherLogin.href}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-white text-[#0B1F3A] text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <span>Öğretmen Paneline Geç</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </MotionReveal>
        </div>

        {/* Calm architectural visual strip anchoring the page close */}
        <MotionReveal
          delay={0.08}
          className="mt-8 rounded-2xl overflow-hidden border border-slate-200/90 bg-white grid grid-cols-1 lg:grid-cols-12 items-stretch"
        >
          <div className="lg:col-span-7 relative min-h-[220px] sm:min-h-[280px] bg-gradient-to-br from-[#0B1F3A] to-[#1E3A8A]">
            <Image
              src={classroomSpaceImage}
              alt="Modern eğitim kütüphanesinde düzenli çalışma alanı ve ders kitapları"
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover object-center"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-center">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
              Sistemli Çalışma, Sağlam Temel
            </h3>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              7. sınıf müfredatında edinilen kazanımlar, 8. sınıf LGS başarısının
              en önemli yapı taşıdır. Platform; düzenli soru pratiği ve sade
              arayüzüyle dikkati dağıtmadan çalışmaya odaklanmanı sağlar.
            </p>
            <div className="mt-6">
              <Link
                href="/hakkimizda"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors"
              >
                <span>Platform Hakkında Bilgi Al</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
