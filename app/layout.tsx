import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { FirebaseProvider } from '@/components/providers/FirebaseProvider';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import SiteChrome from '@/components/layout/SiteChrome';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '7. Sınıf LGS Dijital Soru Bankası',
  description:
    '7. sınıf öğrencilerinin LGS hazırlık sürecinde beş farklı derste konu bazlı ve yeni nesil testlerle çalışabileceği dijital soru bankası platformu.',
  openGraph: {
    title: '7. Sınıf LGS Dijital Soru Bankası',
    description:
      '7. sınıf öğrencilerinin LGS hazırlık sürecinde beş farklı derste konu bazlı ve yeni nesil testlerle çalışabileceği dijital soru bankası platformu.',
    type: 'website',
    locale: 'tr_TR',
  },
  twitter: {
    card: 'summary_large_image',
    title: '7. Sınıf LGS Dijital Soru Bankası',
    description:
      '7. sınıf öğrencilerinin LGS hazırlık sürecinde beş farklı derste konu bazlı ve yeni nesil testlerle çalışabileceği dijital soru bankası platformu.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="tr"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#F6F8FC] text-[#0B1F3A] antialiased">
        <ErrorBoundary>
          <FirebaseProvider>
            <SiteChrome>{children}</SiteChrome>
          </FirebaseProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
