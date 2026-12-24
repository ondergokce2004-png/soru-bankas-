import {
  GradeLevelItem,
  LearningOutcome,
  Subject,
  SubjectAccentTheme,
  SubjectIconKey,
  SubjectSlug,
  Topic,
  Unit,
} from '@/lib/types';
import { normalizeCurriculumTitle } from './builder';
import {
  DIN_5_UNITS,
  FEN_5_UNITS,
  ING_5_UNITS,
  MAT_5_UNITS,
  SOSYAL_5_UNITS,
  TUR_5_UNITS,
} from './grade5';
import {
  DIN_6_UNITS,
  FEN_6_UNITS,
  ING_6_UNITS,
  MAT_6_UNITS,
  SOSYAL_6_UNITS,
  TUR_6_UNITS,
} from './grade6';
import { MATEMATIK_UNITS } from './matematik';
import { FEN_UNITS } from './fen-bilimleri';
import { TURKCE_UNITS } from './turkce';
import { SOSYAL_7_UNITS } from './sosyal-bilgiler';
import { INGILIZCE_UNITS } from './ingilizce';
import { DIN_UNITS } from './din-kulturu';
import {
  DIN_8_UNITS,
  FEN_8_UNITS,
  ING_8_UNITS,
  MAT_8_UNITS,
  SOSYAL_8_UNITS,
  TUR_8_UNITS,
} from './grade8';

export const BUILT_IN_SUBJECT_SLUGS: readonly string[] = [
  'matematik',
  'fen-bilimleri',
  'turkce',
  'sosyal-bilgiler',
  'ingilizce',
  'din-kulturu',
];

export const DEFAULT_GRADES: GradeLevelItem[] = [
  { id: 'grade-5', level: 5, label: '5. Sınıf', description: 'MEB 5. sınıf ortaokul öğretim programı müfredatı.', order: 5, isActive: true, source: 'curriculum' },
  { id: 'grade-6', level: 6, label: '6. Sınıf', description: 'MEB 6. sınıf ortaokul öğretim programı müfredatı.', order: 6, isActive: true, source: 'curriculum' },
  { id: 'grade-7', level: 7, label: '7. Sınıf', description: 'MEB 7. sınıf LGS hazırlık ve öğretim programı müfredatı.', order: 7, isActive: true, source: 'curriculum' },
  { id: 'grade-8', level: 8, label: '8. Sınıf', description: 'MEB 8. sınıf LGS öğretim programı (İnkılap Tarihi dahil).', order: 8, isActive: true, source: 'curriculum' },
];

export const SUBJECT_THEME_PRESETS: Record<string, SubjectAccentTheme> = {
  matematik: { iconBg: 'bg-[#0B1F3A]', iconText: 'text-white', hoverBorder: 'hover:border-[#1D4ED8]/60', accentText: 'text-[#1D4ED8]', softSurface: 'bg-[#EFF4FF]', ruleColor: 'bg-[#1D4ED8]' },
  'fen-bilimleri': { iconBg: 'bg-[#0C4A6E]', iconText: 'text-white', hoverBorder: 'hover:border-[#0284C7]/60', accentText: 'text-[#0369A1]', softSurface: 'bg-[#F0F9FF]', ruleColor: 'bg-[#0284C7]' },
  turkce: { iconBg: 'bg-[#1E3A8A]', iconText: 'text-white', hoverBorder: 'hover:border-[#2563EB]/60', accentText: 'text-[#1E40AF]', softSurface: 'bg-[#EEF2FF]', ruleColor: 'bg-[#2563EB]' },
  'sosyal-bilgiler': { iconBg: 'bg-[#0F766E]', iconText: 'text-white', hoverBorder: 'hover:border-[#0D9488]/60', accentText: 'text-[#0F766E]', softSurface: 'bg-[#F0FDFA]', ruleColor: 'bg-[#0D9488]' },
  ingilizce: { iconBg: 'bg-[#1D4ED8]', iconText: 'text-white', hoverBorder: 'hover:border-[#3B82F6]/60', accentText: 'text-[#1D4ED8]', softSurface: 'bg-[#EFF6FF]', ruleColor: 'bg-[#3B82F6]' },
  'din-kulturu': { iconBg: 'bg-[#172554]', iconText: 'text-white', hoverBorder: 'hover:border-[#1E40AF]/60', accentText: 'text-[#172554]', softSurface: 'bg-[#F1F5F9]', ruleColor: 'bg-[#1E3A8A]' },
  default: { iconBg: 'bg-[#334155]', iconText: 'text-white', hoverBorder: 'hover:border-[#475569]/60', accentText: 'text-[#334155]', softSurface: 'bg-[#F8FAFC]', ruleColor: 'bg-[#475569]' },
};

export interface SubjectMetaDefaults {
  name: string;
  shortName: string;
  code: string;
  iconKey: SubjectIconKey;
  unitLabel: 'Ünite' | 'Tema';
  summary: string;
  theme: SubjectAccentTheme;
}

export function getDefaultSubjectMeta(slug: string, gradeLevel = 7): SubjectMetaDefaults {
  switch (slug) {
    case 'matematik':
      return { name: 'Matematik', shortName: 'Matematik', code: 'MAT', iconKey: 'calculator', unitLabel: gradeLevel === 7 ? 'Tema' : 'Ünite', summary: `${gradeLevel}. sınıf sayılar, cebir, geometri ve veri işleme kazanımları.`, theme: SUBJECT_THEME_PRESETS.matematik };
    case 'fen-bilimleri':
      return { name: 'Fen Bilimleri', shortName: 'Fen Bilimleri', code: 'FEN', iconKey: 'flask', unitLabel: 'Ünite', summary: `${gradeLevel}. sınıf doğa, madde, enerji, canlılar ve bilim kazanımları.`, theme: SUBJECT_THEME_PRESETS['fen-bilimleri'] };
    case 'turkce':
      return { name: 'Türkçe', shortName: 'Türkçe', code: 'TUR', iconKey: 'book-open', unitLabel: 'Tema', summary: `${gradeLevel}. sınıf okuma, anlama, söz varlığı ve dil bilgisi kazanımları.`, theme: SUBJECT_THEME_PRESETS.turkce };
    case 'sosyal-bilgiler':
      return gradeLevel === 8
        ? { name: 'Sosyal Bilgiler (T.C. İnkılap Tarihi ve Atatürkçülük)', shortName: 'İnkılap Tarihi', code: 'İTA', iconKey: 'globe', unitLabel: 'Ünite', summary: '8. sınıf T.C. İnkılap Tarihi ve Atatürkçülük ünite, konu ve kazanımları.', theme: SUBJECT_THEME_PRESETS['sosyal-bilgiler'] }
        : { name: 'Sosyal Bilgiler', shortName: 'Sosyal Bilgiler', code: 'SB', iconKey: 'globe', unitLabel: 'Ünite', summary: `${gradeLevel}. sınıf tarih, coğrafya, kültür, vatandaşlık ve ekonomi kazanımları.`, theme: SUBJECT_THEME_PRESETS['sosyal-bilgiler'] };
    case 'ingilizce':
      return { name: 'İngilizce', shortName: 'İngilizce', code: 'ING', iconKey: 'languages', unitLabel: gradeLevel === 7 ? 'Tema' : 'Ünite', summary: `${gradeLevel}. sınıf İngilizce iletişim, kelime ve anlama kazanımları.`, theme: SUBJECT_THEME_PRESETS.ingilizce };
    case 'din-kulturu':
      return { name: 'Din Kültürü ve Ahlak Bilgisi', shortName: 'Din Kültürü', code: 'DKAB', iconKey: 'landmark', unitLabel: 'Ünite', summary: `${gradeLevel}. sınıf inanç, ibadet, ahlak ve kültür kazanımları.`, theme: SUBJECT_THEME_PRESETS['din-kulturu'] };
    default:
      return { name: slug, shortName: slug, code: slug.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase() || 'DERS', iconKey: 'book-open', unitLabel: 'Ünite', summary: `${gradeLevel}. sınıf özel müfredat dersi.`, theme: SUBJECT_THEME_PRESETS.default };
  }
}

function makeSubject(gradeLevel: number, slug: SubjectSlug, units: Unit[]): Subject {
  const meta = getDefaultSubjectMeta(slug, gradeLevel);
  const topics = units.flatMap((u) => u.topics);
  const outcomeCount = topics.reduce((sum, t) => sum + (t.outcomes?.length ?? 0), 0);
  return {
    id: gradeLevel === 7 ? `subject-${slug}` : `g${gradeLevel}-subject-${slug}`,
    gradeLevel,
    slug,
    name: meta.name,
    shortName: meta.shortName,
    code: meta.code,
    summary: meta.summary,
    iconKey: meta.iconKey,
    href: `/soru-bankasi/${slug}`,
    theme: meta.theme,
    unitLabel: meta.unitLabel,
    unitCount: units.length,
    topicCount: topics.length,
    outcomeCount,
    source: 'curriculum',
    isActive: true,
    units: units.map((u) => ({
      ...u,
      gradeLevel: u.gradeLevel ?? gradeLevel,
      source: u.source ?? 'curriculum',
      topics: u.topics.map((t) => ({
        ...t,
        gradeLevel: t.gradeLevel ?? gradeLevel,
        source: t.source ?? 'curriculum',
        outcomes: (t.outcomes ?? []).map((o) => ({ ...o, gradeLevel: o.gradeLevel ?? gradeLevel })),
      })),
    })),
    topics,
  };
}

export const BUILT_IN_SUBJECTS_BY_GRADE: Record<number, Subject[]> = {
  5: [makeSubject(5, 'matematik', MAT_5_UNITS), makeSubject(5, 'fen-bilimleri', FEN_5_UNITS), makeSubject(5, 'turkce', TUR_5_UNITS), makeSubject(5, 'sosyal-bilgiler', SOSYAL_5_UNITS), makeSubject(5, 'ingilizce', ING_5_UNITS), makeSubject(5, 'din-kulturu', DIN_5_UNITS)],
  6: [makeSubject(6, 'matematik', MAT_6_UNITS), makeSubject(6, 'fen-bilimleri', FEN_6_UNITS), makeSubject(6, 'turkce', TUR_6_UNITS), makeSubject(6, 'sosyal-bilgiler', SOSYAL_6_UNITS), makeSubject(6, 'ingilizce', ING_6_UNITS), makeSubject(6, 'din-kulturu', DIN_6_UNITS)],
  7: [makeSubject(7, 'matematik', MATEMATIK_UNITS), makeSubject(7, 'fen-bilimleri', FEN_UNITS), makeSubject(7, 'turkce', TURKCE_UNITS), makeSubject(7, 'sosyal-bilgiler', SOSYAL_7_UNITS), makeSubject(7, 'ingilizce', INGILIZCE_UNITS), makeSubject(7, 'din-kulturu', DIN_UNITS)],
  8: [makeSubject(8, 'matematik', MAT_8_UNITS), makeSubject(8, 'fen-bilimleri', FEN_8_UNITS), makeSubject(8, 'turkce', TUR_8_UNITS), makeSubject(8, 'sosyal-bilgiler', SOSYAL_8_UNITS), makeSubject(8, 'ingilizce', ING_8_UNITS), makeSubject(8, 'din-kulturu', DIN_8_UNITS)],
};

export function getBuiltInSubjectsByGrade(gradeLevel: number): Subject[] {
  return BUILT_IN_SUBJECTS_BY_GRADE[gradeLevel] ?? [];
}

export interface CustomCurriculumSubjectInput {
  id: string;
  slug: string;
  name: string;
  shortName?: string;
  code: string;
  summary?: string;
  iconKey?: SubjectIconKey;
  unitLabel?: 'Ünite' | 'Tema';
  gradeLevels?: number[];
  isActive?: boolean;
  order?: number;
}

export interface CustomCurriculumUnitInput {
  id: string;
  gradeLevel: number;
  subjectSlug: string;
  order: number;
  kind: 'Ünite' | 'Tema';
  title: string;
}

export interface MergeCurriculumTreeInput {
  baseGrades?: GradeLevelItem[];
  customGrades?: GradeLevelItem[];
  customSubjects?: CustomCurriculumSubjectInput[];
  customUnits?: CustomCurriculumUnitInput[];
  customTopics?: Topic[];
  customOutcomes?: LearningOutcome[];
}

export interface MergedCurriculumTree {
  grades: GradeLevelItem[];
  subjectsByGrade: Record<number, Subject[]>;
}

export function mergeCurriculumTree(input: MergeCurriculumTreeInput = {}): MergedCurriculumTree {
  const baseGrades = input.baseGrades ?? DEFAULT_GRADES;
  const customGrades = input.customGrades ?? [];
  const customSubjects = input.customSubjects ?? [];
  const customUnits = input.customUnits ?? [];
  const customTopics = input.customTopics ?? [];
  const customOutcomes = input.customOutcomes ?? [];

  const gradeMap = new Map<number, GradeLevelItem>();
  for (const g of baseGrades) gradeMap.set(g.level, { ...g });
  for (const cg of customGrades) {
    const existing = gradeMap.get(cg.level);
    gradeMap.set(cg.level, existing ? { ...existing, ...cg, id: existing.id, source: existing.source ?? 'curriculum' } : { ...cg, source: 'custom' });
  }

  const grades = Array.from(gradeMap.values()).sort((a, b) => (a.order ?? a.level) - (b.order ?? b.level));
  const subjectsByGrade: Record<number, Subject[]> = {};

  for (const grade of grades) {
    const level = grade.level;
    const subjectMap = new Map<string, Subject>();
    for (const s of getBuiltInSubjectsByGrade(level)) {
      subjectMap.set(s.slug, {
        ...s,
        gradeLevel: level,
        units: s.units.map((u) => ({ ...u, gradeLevel: level, topics: u.topics.map((t) => ({ ...t, gradeLevel: level, outcomes: [...(t.outcomes ?? [])] })) })),
      });
    }

    for (const cs of customSubjects) {
      const applies = !cs.gradeLevels || cs.gradeLevels.length === 0 || cs.gradeLevels.includes(level);
      if (!applies) continue;
      const existing = subjectMap.get(cs.slug);
      if (existing) {
        subjectMap.set(cs.slug, { ...existing, name: cs.name || existing.name, shortName: cs.shortName || cs.name || existing.shortName, code: cs.code || existing.code, summary: cs.summary ?? existing.summary, iconKey: cs.iconKey ?? existing.iconKey, unitLabel: cs.unitLabel ?? existing.unitLabel, isActive: cs.isActive !== undefined ? cs.isActive : existing.isActive });
      } else {
        const d = getDefaultSubjectMeta(cs.slug, level);
        subjectMap.set(cs.slug, { id: `g${level}-subject-${cs.slug}`, gradeLevel: level, slug: cs.slug, name: cs.name || d.name, shortName: cs.shortName || cs.name || d.shortName, code: cs.code || d.code, summary: cs.summary || d.summary, iconKey: cs.iconKey ?? d.iconKey, href: `/soru-bankasi/${cs.slug}`, theme: d.theme, unitLabel: cs.unitLabel ?? d.unitLabel, unitCount: 0, topicCount: 0, outcomeCount: 0, source: 'custom', isActive: cs.isActive !== undefined ? cs.isActive : true, units: [], topics: [] });
      }
    }

    const mergedSubjects: Subject[] = [];
    for (const subject of subjectMap.values()) {
      const unitMap = new Map<string, Unit>();
      const seenUnitTitles = new Set<string>();
      for (const u of subject.units) {
        unitMap.set(u.id, { ...u, gradeLevel: level, topics: u.topics.map((t) => ({ ...t, gradeLevel: level, outcomes: [...(t.outcomes ?? [])] })) });
        seenUnitTitles.add(normalizeCurriculumTitle(u.title));
      }

      for (const cu of customUnits.filter((u) => u.gradeLevel === level && u.subjectSlug === subject.slug).sort((a, b) => a.order - b.order)) {
        if (unitMap.has(cu.id)) continue;
        const normTitle = normalizeCurriculumTitle(cu.title);
        if (seenUnitTitles.has(normTitle)) continue;
        seenUnitTitles.add(normTitle);
        unitMap.set(cu.id, { id: cu.id, gradeLevel: level, subjectSlug: subject.slug, order: cu.order || unitMap.size + 1, kind: cu.kind || subject.unitLabel, title: cu.title, source: 'custom', topics: [] });
      }

      const units: Unit[] = Array.from(unitMap.values()).map((unit) => {
        const seenTopicTitles = new Set<string>();
        const baseTopics: Topic[] = unit.topics.map((topic) => {
          seenTopicTitles.add(normalizeCurriculumTitle(topic.title));
          const seenOutcomeTexts = new Set<string>();
          const mergedOutcomes: LearningOutcome[] = [];
          (topic.outcomes ?? []).forEach((o) => {
            const key = normalizeCurriculumTitle(o.text);
            if (!seenOutcomeTexts.has(key)) { seenOutcomeTexts.add(key); mergedOutcomes.push({ ...o, gradeLevel: level }); }
          });
          customOutcomes
            .filter((o) => (o.gradeLevel ?? 7) === level && o.subjectSlug === subject.slug && o.unitId === unit.id && o.topicId === topic.id)
            .forEach((o) => {
              const key = normalizeCurriculumTitle(o.text);
              if (!seenOutcomeTexts.has(key)) { seenOutcomeTexts.add(key); mergedOutcomes.push({ ...o, gradeLevel: level }); }
            });
          return { ...topic, gradeLevel: level, outcomes: mergedOutcomes };
        });

        const extraTopics: Topic[] = [];
        customTopics
          .filter((t) => (t.gradeLevel ?? 7) === level && t.subjectSlug === subject.slug && t.unitId === unit.id)
          .forEach((topic) => {
            const key = normalizeCurriculumTitle(topic.title);
            if (seenTopicTitles.has(key)) return;
            seenTopicTitles.add(key);
            const seenOutcomeTexts = new Set<string>();
            const topicOutcomes: LearningOutcome[] = [];
            customOutcomes
              .filter((o) => (o.gradeLevel ?? 7) === level && o.subjectSlug === subject.slug && o.unitId === unit.id && o.topicId === topic.id)
              .forEach((o) => {
                const ok = normalizeCurriculumTitle(o.text);
                if (!seenOutcomeTexts.has(ok)) { seenOutcomeTexts.add(ok); topicOutcomes.push({ ...o, gradeLevel: level }); }
              });
            extraTopics.push({ ...topic, gradeLevel: level, order: baseTopics.length + extraTopics.length + 1, source: 'custom', outcomes: topicOutcomes });
          });

        return { ...unit, topics: [...baseTopics, ...extraTopics] };
      });

      const topics = units.flatMap((u) => u.topics);
      mergedSubjects.push({ ...subject, units, topics, unitCount: units.length, topicCount: topics.length, outcomeCount: topics.reduce((sum, t) => sum + (t.outcomes?.length ?? 0), 0) });
    }
    subjectsByGrade[level] = mergedSubjects;
  }

  return { grades, subjectsByGrade };
}
