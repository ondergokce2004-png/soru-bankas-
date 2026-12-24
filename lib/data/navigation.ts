import { NavLinkItem } from '@/lib/types';

export const PRIMARY_NAV_LINKS: NavLinkItem[] = [
  { label: 'Ana Sayfa', href: '/' },
  { label: 'Dersler', href: '/dersler' },
  { label: 'Soru Bankası', href: '/soru-bankasi' },
  { label: 'Yeni Nesil Sorular', href: '/yeni-nesil-sorular' },
  { label: 'Hakkımızda', href: '/hakkimizda' },
];

export const AUTH_NAV_LINKS = {
  teacherLogin: { label: 'Öğretmen Girişi', href: '/ogretmen-girisi' },
  studentLogin: { label: 'Öğrenci Girişi', href: '/ogrenci-girisi' },
} as const;
