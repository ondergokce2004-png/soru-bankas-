import { Subject, SubjectSlug, Unit } from '@/lib/types';
import { MATEMATIK_UNITS } from './curriculum/matematik';
import { FEN_UNITS } from './curriculum/fen-bilimleri';
import { TURKCE_UNITS } from './curriculum/turkce';
import { SOSYAL_7_UNITS } from './curriculum/sosyal-bilgiler';
import { INGILIZCE_UNITS } from './curriculum/ingilizce';
import { DIN_UNITS } from './curriculum/din-kulturu';

function summarizeUnits(units: Unit[]) {
  const topics = units.flatMap((unit) => unit.topics);
  const outcomeCount = topics.reduce(
    (sum, topic) => sum + (topic.outcomes?.length ?? 0),
    0
  );
  return {
    unitCount: units.length,
    topicCount: topics.length,
    outcomeCount,
    topics,
  };
}

const matStats = summarizeUnits(MATEMATIK_UNITS);
const fenStats = summarizeUnits(FEN_UNITS);
const turStats = summarizeUnits(TURKCE_UNITS);
const sosyalStats = summarizeUnits(SOSYAL_7_UNITS);
const ingStats = summarizeUnits(INGILIZCE_UNITS);
const dinStats = summarizeUnits(DIN_UNITS);

export const SUBJECTS: Subject[] = [
  {
    id: 'subject-matematik',
    slug: 'matematik',
    name: 'Matematik',
    shortName: 'Matematik',
    code: 'MAT',
    summary: 'Sayılar ve nicelikler, dönüşüm, istatistik, olasılık, cebirsel düşünme ve geometrik cisimlerde aşamalı soru pratiği.',
    iconKey: 'calculator',
    href: '/soru-bankasi/matematik',
    unitLabel: 'Tema',
    theme: { iconBg: 'bg-[#0B1F3A]', iconText: 'text-white', hoverBorder: 'hover:border-[#1D4ED8]/60', accentText: 'text-[#1D4ED8]', softSurface: 'bg-[#EFF4FF]', ruleColor: 'bg-[#1D4ED8]' },
    units: MATEMATIK_UNITS,
    ...matStats,
  },
  {
    id: 'subject-fen',
    slug: 'fen-bilimleri',
    name: 'Fen Bilimleri',
    shortName: 'Fen Bilimleri',
    code: 'FEN',
    summary: 'Uzay çağı, kuvvet ve enerji, vücudumuzdaki sistemler, ışık, maddenin doğası, elektriklenme ve sürdürülebilir yaşam.',
    iconKey: 'flask',
    href: '/soru-bankasi/fen-bilimleri',
    unitLabel: 'Ünite',
    theme: { iconBg: 'bg-[#0C4A6E]', iconText: 'text-white', hoverBorder: 'hover:border-[#0284C7]/60', accentText: 'text-[#0369A1]', softSurface: 'bg-[#F0F9FF]', ruleColor: 'bg-[#0284C7]' },
    units: FEN_UNITS,
    ...fenStats,
  },
  {
    id: 'subject-turkce',
    slug: 'turkce',
    name: 'Türkçe',
    shortName: 'Türkçe',
    code: 'TUR',
    summary: 'Sözcük, cümle ve parçada anlam; fiiller, söz sanatları, metin türleri, yazım kuralları ve anlatım bozuklukları.',
    iconKey: 'book-open',
    href: '/soru-bankasi/turkce',
    unitLabel: 'Tema',
    theme: { iconBg: 'bg-[#1E3A8A]', iconText: 'text-white', hoverBorder: 'hover:border-[#2563EB]/60', accentText: 'text-[#1E40AF]', softSurface: 'bg-[#EEF2FF]', ruleColor: 'bg-[#2563EB]' },
    units: TURKCE_UNITS,
    ...turStats,
  },
  {
    id: 'subject-sosyal-bilgiler',
    slug: 'sosyal-bilgiler',
    name: 'Sosyal Bilgiler',
    shortName: 'Sosyal Bilgiler',
    code: 'SB',
    summary: 'İletişim, Osmanlı tarihi, nüfus ve göç, bilimin serüveni, ekonomi, demokrasi ve küresel bağlantılar.',
    iconKey: 'globe',
    href: '/soru-bankasi/sosyal-bilgiler',
    unitLabel: 'Ünite',
    theme: { iconBg: 'bg-[#0F766E]', iconText: 'text-white', hoverBorder: 'hover:border-[#0D9488]/60', accentText: 'text-[#0F766E]', softSurface: 'bg-[#F0FDFA]', ruleColor: 'bg-[#0D9488]' },
    units: SOSYAL_7_UNITS,
    ...sosyalStats,
  },
  {
    id: 'subject-ingilizce',
    slug: 'ingilizce',
    name: 'İngilizce',
    shortName: 'İngilizce',
    code: 'ING',
    summary: 'Okul yaşamı, öğrenme araçları, sağlıklı yaşam, aile, şehir, dünya kültürü, doğa ve gelecek temalarında kapsamlı pratik.',
    iconKey: 'languages',
    href: '/soru-bankasi/ingilizce',
    unitLabel: 'Tema',
    theme: { iconBg: 'bg-[#1D4ED8]', iconText: 'text-white', hoverBorder: 'hover:border-[#3B82F6]/60', accentText: 'text-[#1D4ED8]', softSurface: 'bg-[#EFF6FF]', ruleColor: 'bg-[#3B82F6]' },
    units: INGILIZCE_UNITS,
    ...ingStats,
  },
  {
    id: 'subject-din',
    slug: 'din-kulturu',
    name: 'Din Kültürü ve Ahlak Bilgisi',
    shortName: 'Din Kültürü',
    code: 'DKAB',
    summary: 'Melek ve ahiret inancı, hac ve kurban, ahlaki davranışlar, Hz. Muhammed’in örnekliği ve İslam düşüncesinde yorumlar.',
    iconKey: 'landmark',
    href: '/soru-bankasi/din-kulturu',
    unitLabel: 'Ünite',
    theme: { iconBg: 'bg-[#172554]', iconText: 'text-white', hoverBorder: 'hover:border-[#1E40AF]/60', accentText: 'text-[#172554]', softSurface: 'bg-[#F1F5F9]', ruleColor: 'bg-[#1E3A8A]' },
    units: DIN_UNITS,
    ...dinStats,
  },
];

export function getSubjectBySlug(slug: string): Subject | undefined {
  return SUBJECTS.find((subject) => subject.slug === (slug as SubjectSlug));
}

export function getTotalCurriculumCounts() {
  return SUBJECTS.reduce(
    (acc, subject) => ({
      subjects: acc.subjects + 1,
      units: acc.units + subject.unitCount,
      topics: acc.topics + subject.topicCount,
      outcomes: acc.outcomes + subject.outcomeCount,
    }),
    { subjects: 0, units: 0, topics: 0, outcomes: 0 }
  );
}
