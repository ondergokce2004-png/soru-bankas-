import PageIntro from '@/components/layout/PageIntro';
import TeacherLoginCard from '@/components/auth/TeacherLoginCard';

export default function OgretmenGirisiPage() {
  return (
    <>
      <PageIntro
        breadcrumbs={[{ label: 'Ana Sayfa', href: '/' }, { label: 'Öğretmen Girişi' }]}
        title="Öğretmen Girişi"
        description="Öğretmen yönetim paneli, soru bankası ve test oluşturma araçlarına erişim sayfası."
      />
      <TeacherLoginCard />
    </>
  );
}
