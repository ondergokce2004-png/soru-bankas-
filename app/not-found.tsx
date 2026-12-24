import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="py-24 bg-[#F6F8FC]">
      <div className="max-w-lg mx-auto px-4 text-center">
        <p className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
          404
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold text-[#0B1F3A]">
          Sayfa Bulunamadı
        </h1>
        <p className="mt-3 text-[15px] text-slate-600 leading-relaxed">
          Aradığınız sayfa taşınmış veya mevcut olmayabilir. Ana sayfaya dönerek
          derslere ve soru bankasına ulaşabilirsiniz.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Ana Sayfaya Dön</span>
        </Link>
      </div>
    </section>
  );
}
