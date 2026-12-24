import PageIntro from '@/components/layout/PageIntro';
import StudentAuthCard from '@/components/auth/StudentAuthCard';

export default function OgrenciGirisiPage() {
  return (
    <>
      <PageIntro
        breadcrumbs={[
          { label: 'Ana Sayfa', href: '/' },
          { label: 'Öğrenci Girişi' },
        ]}
        title="Öğrenci Girişi ve Kayıt"
        description="Kendi öğrenci hesabınızla giriş yapın veya ücretsiz kayıt olarak 7. sınıf LGS soru bankasına hemen başlayın."
      />
      <StudentAuthCard />
    </>
  );
}
