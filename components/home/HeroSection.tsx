'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, GraduationCap } from 'lucide-react';
import heroStudyImage from '@/src/assets/images/hero_lgs_study_1797920587071.jpg';
import { AUTH_NAV_LINKS } from '@/lib/data/navigation';

export default function HeroSection() {
  return (
    <section className="relative bg-white border-b border-slate-200/80 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left column: Headline, subheading, primary & secondary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <p className="text-sm font-semibold text-[#1D4ED8] tracking-wide mb-4">
              7. Sınıf LGS Hazırlık Platformu
            </p>

            <h1 className="font-display text-[clamp(2.25rem,3.8vw,3.5rem)] font-bold text-[#0B1F3A] leading-[1.12] tracking-[-0.02em] text-balance">
              7. Sınıftan LGS&apos;ye Güçlü Bir Başlangıç!
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Beş farklı derste, binlerce soru ve yeni nesil testlerle başarıya
              hazırlan.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link
                href={AUTH_NAV_LINKS.studentLogin.href}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-[15px] font-semibold hover:bg-[#1E40AF] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <span>Öğrenci Girişi</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                href={AUTH_NAV_LINKS.teacherLogin.href}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-white text-[#0B1F3A] border border-slate-300 text-[15px] font-semibold hover:border-[#0B1F3A] hover:bg-slate-50 transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
                <span>Öğretmen Girişi</span>
              </Link>
            </div>

            <div className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-slate-500">
              <span>Matematik</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>Fen Bilimleri</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>Türkçe</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>İngilizce</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>Din Kültürü</span>
            </div>
          </motion.div>

          {/* Right column: Full-height editorial hero photography */}
          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 relative min-h-[280px] sm:min-h-[380px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-slate-200/90 bg-gradient-to-br from-[#0B1F3A] via-[#173A6E] to-[#1D4ED8]"
          >
            <Image
              src={heroStudyImage}
              alt="Çalışma masasında LGS hazırlığı yapan 7. sınıf öğrencisi ve ders defterleri"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
              referrerPolicy="no-referrer"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
