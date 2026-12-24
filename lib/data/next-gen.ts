export type NextGenSubtype =
  | 'uzun_paragraf'
  | 'gunluk_yasam'
  | 'grafik_yorumlama'
  | 'tablo_yorumlama'
  | 'gorsel_yorumlama'
  | 'matematiksel_muhakeme'
  | 'deney_gozlem'
  | 'mantik_sorulari'
  | 'cikarim_yapma';

export interface NextGenSubtypeOption {
  value: NextGenSubtype;
  label: string;
  shortLabel: string;
  description: string;
}

export const NEXT_GEN_SUBTYPES: NextGenSubtypeOption[] = [
  {
    value: 'uzun_paragraf',
    label: 'Uzun Paragraf Soruları',
    shortLabel: 'Uzun Paragraf',
    description: 'Ana fikir, yardımcı düşünce ve çok katmanlı metin çözümleme becerileri.',
  },
  {
    value: 'gunluk_yasam',
    label: 'Günlük Yaşam Problemleri',
    shortLabel: 'Günlük Yaşam',
    description: 'Gerçek hayat durumlarını 7. sınıf kazanımlarıyla modelleyip çözme.',
  },
  {
    value: 'grafik_yorumlama',
    label: 'Grafik Yorumlama',
    shortLabel: 'Grafik Yorumlama',
    description: 'Sütun, çizgi ve daire grafiğinden veri okuma, karşılaştırma ve çıkarım.',
  },
  {
    value: 'tablo_yorumlama',
    label: 'Tablo Yorumlama',
    shortLabel: 'Tablo Yorumlama',
    description: 'Çok değişkenli tablolardaki örüntüleri, farkları ve ilişkileri analiz etme.',
  },
  {
    value: 'gorsel_yorumlama',
    label: 'Görsel Yorumlama',
    shortLabel: 'Görsel Yorumlama',
    description: 'Şema, afiş, harita ve şekil üzerinden bilgi sentezleme.',
  },
  {
    value: 'matematiksel_muhakeme',
    label: 'Matematiksel Muhakeme',
    shortLabel: 'Matematiksel Muhakeme',
    description: 'Rasyonel sayılar, oran-orantı ve denklemlerle akıl yürütme soruları.',
  },
  {
    value: 'deney_gozlem',
    label: 'Deney ve Gözlem Yorumlama',
    shortLabel: 'Deney & Gözlem',
    description: 'Bağımlı-bağımsız değişken belirleme ve deney düzeneğinden sonuca ulaşma.',
  },
  {
    value: 'mantik_sorulari',
    label: 'Mantık Soruları',
    shortLabel: 'Mantık',
    description: 'Koşul-sonuç, sıralama, eşleştirme ve sözel/sayısal mantık yürütme.',
  },
  {
    value: 'cikarim_yapma',
    label: 'Çıkarım Yapma',
    shortLabel: 'Çıkarım Yapma',
    description: 'Verilen ipuçları, kanıtlar ve bağlamdan mantıklı yargıya varma.',
  },
];

export const NEXT_GEN_SUBTYPE_VALUES = NEXT_GEN_SUBTYPES.map((s) => s.value) as NextGenSubtype[];

export const NEXT_GEN_SUBTYPE_LABELS: Record<NextGenSubtype, string> = NEXT_GEN_SUBTYPES.reduce(
  (acc, item) => {
    acc[item.value] = item.label;
    return acc;
  },
  {} as Record<NextGenSubtype, string>
);

export const NEXT_GEN_SUBTYPE_SHORT_LABELS: Record<NextGenSubtype, string> = NEXT_GEN_SUBTYPES.reduce(
  (acc, item) => {
    acc[item.value] = item.shortLabel;
    return acc;
  },
  {} as Record<NextGenSubtype, string>
);

export type TeacherApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface TeacherPermissions {
  canViewBank: boolean;
  canAddQuestion: boolean;
  canEditQuestion: boolean;
  canDeleteQuestion: boolean;
  canCreateTest: boolean;
  canManageCurriculum: boolean;
}

export const DEFAULT_TEACHER_PERMISSIONS: TeacherPermissions = {
  canViewBank: true,
  canAddQuestion: true,
  canEditQuestion: true,
  canDeleteQuestion: true,
  canCreateTest: true,
  canManageCurriculum: true,
};

export const TEACHER_PERMISSION_LABELS: Array<{ key: keyof TeacherPermissions; label: string; description: string }> = [
  { key: 'canViewBank', label: 'Soru Bankasını Görme', description: 'Kendi sorularını ve yeni nesil havuzunu görüntüleyebilir.' },
  { key: 'canAddQuestion', label: 'Soru Ekleme', description: 'Yeni konu ve yeni nesil LGS soruları ekleyebilir.' },
  { key: 'canEditQuestion', label: 'Soru Düzenleme', description: 'Mevcut sorularını güncelleyebilir.' },
  { key: 'canDeleteQuestion', label: 'Soru Silme', description: 'Kendi eklediği soruları silebilir.' },
  { key: 'canCreateTest', label: 'Test Oluşturma', description: 'Yeni testler oluşturabilir ve testlerini yönetebilir.' },
  { key: 'canManageCurriculum', label: 'Müfredat Yönetimi', description: 'Özel konu ve kazanım ekleyebilir.' },
];

export interface StudentPermissions {
  canViewSubjects: boolean;
  canUseQuestionBank: boolean;
  canUseNextGen: boolean;
  canUseWrongNotebook: boolean;
  canViewTests: boolean;
}

export const DEFAULT_STUDENT_PERMISSIONS: StudentPermissions = {
  canViewSubjects: true,
  canUseQuestionBank: true,
  canUseNextGen: true,
  canUseWrongNotebook: true,
  canViewTests: true,
};

export const STUDENT_PERMISSION_LABELS: Array<{ key: keyof StudentPermissions; label: string; description: string }> = [
  { key: 'canViewSubjects', label: 'Ders ve Konular', description: 'Ders ve konu listelerini görüntüleyebilir.' },
  { key: 'canUseQuestionBank', label: 'Soru Bankası', description: 'Konu bazlı soru çözebilir ve rastgele soru getirebilir.' },
  { key: 'canUseNextGen', label: 'Yeni Nesil Sorular', description: 'LGS tarzı beceri temelli soruları çözebilir.' },
  { key: 'canUseWrongNotebook', label: 'Yanlış Defteri', description: 'Yanlış yaptığı soruları tekrar çözüp takip edebilir.' },
  { key: 'canViewTests', label: 'Testler', description: 'Yayınlanan deneme ve kazanım testlerini görebilir.' },
];

export const DEFAULT_CLASS_OPTIONS = ['7-A', '7-B', '7-C', '7-D', '7-E', '7-F', '7-G', '7-H'] as const;

export function normalizeTeacherPermissions(raw?: Partial<TeacherPermissions> | null): TeacherPermissions {
  return {
    canViewBank: raw?.canViewBank ?? DEFAULT_TEACHER_PERMISSIONS.canViewBank,
    canAddQuestion: raw?.canAddQuestion ?? DEFAULT_TEACHER_PERMISSIONS.canAddQuestion,
    canEditQuestion: raw?.canEditQuestion ?? DEFAULT_TEACHER_PERMISSIONS.canEditQuestion,
    canDeleteQuestion: raw?.canDeleteQuestion ?? DEFAULT_TEACHER_PERMISSIONS.canDeleteQuestion,
    canCreateTest: raw?.canCreateTest ?? DEFAULT_TEACHER_PERMISSIONS.canCreateTest,
    canManageCurriculum: raw?.canManageCurriculum ?? DEFAULT_TEACHER_PERMISSIONS.canManageCurriculum,
  };
}

export function normalizeStudentPermissions(raw?: Partial<StudentPermissions> | null): StudentPermissions {
  return {
    canViewSubjects: raw?.canViewSubjects ?? DEFAULT_STUDENT_PERMISSIONS.canViewSubjects,
    canUseQuestionBank: raw?.canUseQuestionBank ?? DEFAULT_STUDENT_PERMISSIONS.canUseQuestionBank,
    canUseNextGen: raw?.canUseNextGen ?? DEFAULT_STUDENT_PERMISSIONS.canUseNextGen,
    canUseWrongNotebook: raw?.canUseWrongNotebook ?? DEFAULT_STUDENT_PERMISSIONS.canUseWrongNotebook,
    canViewTests: raw?.canViewTests ?? DEFAULT_STUDENT_PERMISSIONS.canViewTests,
  };
}

export function isValidNextGenSubtype(value: unknown): value is NextGenSubtype {
  return typeof value === 'string' && NEXT_GEN_SUBTYPE_VALUES.includes(value as NextGenSubtype);
}

export function emailToInviteId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);
}

export function normalizeAccessCode(code: string): string {
  return code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

export function generateRandomAccessCode(prefix = 'LGS7'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const makeGroup = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };
  return `${normalizeAccessCode(prefix) || 'LGS7'}-${makeGroup(4)}-${makeGroup(4)}`;
}
