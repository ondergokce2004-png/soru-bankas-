import { LearningOutcome, SubjectSlug, Topic, Unit } from '@/lib/types';

export interface OutcomeSeed {
  code?: string;
  text: string;
}

export interface TopicSeed {
  title: string;
  description: string;
  subtopics?: string[];
  outcomes: Array<string | OutcomeSeed>;
}

export interface UnitSeed {
  kind: 'Ünite' | 'Tema';
  title: string;
  topics: TopicSeed[];
}

export function normalizeCurriculumTitle(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?'"’“”()]/g, '')
    .trim();
}

export function slugifyTurkish(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Tekil, tekrar içermeyen SINIF -> DERS -> ÜNİTE/TEMA -> KONU -> ALT KONU -> KAZANIM ağacı üretir.
 * Mevcut 7. sınıf ID yapısını (`matematik-u1-t1`) birebir korur.
 */
export function buildUnitsFromSeed(
  subjectSlug: SubjectSlug,
  subjectCode: string,
  unitSeeds: UnitSeed[],
  gradeLevel = 7
): Unit[] {
  const seenUnits = new Set<string>();
  const seenTopics = new Set<string>();
  const units: Unit[] = [];
  const prefix = gradeLevel === 7 ? subjectSlug : `g${gradeLevel}-${subjectSlug}`;

  unitSeeds.forEach((unitSeed, uIdx) => {
    const unitKey = normalizeCurriculumTitle(unitSeed.title);
    if (seenUnits.has(unitKey)) return;
    seenUnits.add(unitKey);

    const unitOrder = uIdx + 1;
    const unitId = `${prefix}-u${unitOrder}`;
    const topics: Topic[] = [];

    unitSeed.topics.forEach((topicSeed) => {
      const topicKey = `${unitKey}::${normalizeCurriculumTitle(topicSeed.title)}`;
      if (seenTopics.has(topicKey)) return;
      seenTopics.add(topicKey);

      const topicOrder = topics.length + 1;
      const topicId = `${unitId}-t${topicOrder}`;
      const seenOutcomes = new Set<string>();
      const outcomes: LearningOutcome[] = [];

      topicSeed.outcomes.forEach((rawOutcome) => {
        const text = typeof rawOutcome === 'string' ? rawOutcome.trim() : rawOutcome.text.trim();
        const explicitCode = typeof rawOutcome === 'string' ? undefined : rawOutcome.code?.trim();
        const outcomeKey = normalizeCurriculumTitle(text);
        if (!outcomeKey || seenOutcomes.has(outcomeKey)) return;
        seenOutcomes.add(outcomeKey);

        const outcomeOrder = outcomes.length + 1;
        outcomes.push({
          id: `${topicId}-k${outcomeOrder}`,
          code:
            explicitCode && explicitCode.length > 0
              ? explicitCode
              : `${subjectCode}.${gradeLevel}.${unitOrder}.${topicOrder}.${outcomeOrder}`,
          gradeLevel,
          subjectSlug,
          unitId,
          topicId,
          text,
          source: 'curriculum',
        });
      });

      topics.push({
        id: topicId,
        gradeLevel,
        subjectSlug,
        unitId,
        order: topicOrder,
        title: topicSeed.title.trim(),
        description: topicSeed.description.trim(),
        ...(topicSeed.subtopics && topicSeed.subtopics.length > 0
          ? { subtopics: topicSeed.subtopics.map((s) => s.trim()).filter(Boolean) }
          : {}),
        source: 'curriculum',
        outcomes,
      });
    });

    units.push({
      id: unitId,
      gradeLevel,
      subjectSlug,
      order: unitOrder,
      kind: unitSeed.kind,
      title: unitSeed.title.trim(),
      source: 'curriculum',
      topics,
    });
  });

  return units;
}
