'use client';

import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import Footer from './Footer';

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith('/ogretmen-paneli') || pathname.startsWith('/ogrenci-paneli')) {
    return <main className="min-h-screen w-full">{children}</main>;
  }
  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] text-[#0B1F3A]">
      <Navbar />
      <main className="flex-1 w-full">{children}</main>
      <Footer />
    </div>
  );
}
