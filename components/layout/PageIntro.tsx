import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageIntroProps {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  description: string;
}

export default function PageIntro({
  breadcrumbs,
  title,
  description,
}: PageIntroProps) {
  return (
    <div className="bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <nav aria-label="Sayfa konumu" className="mb-4">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500">
            {breadcrumbs.map((crumb, index) => (
              <li key={crumb.label} className="inline-flex items-center gap-1.5">
                {index > 0 && (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                )}
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-[#1D4ED8] transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-[#0B1F3A] font-medium">{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B1F3A] text-balance">
          {title}
        </h1>
        <p className="mt-3 text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-2xl">
          {description}
        </p>
      </div>
    </div>
  );
}
