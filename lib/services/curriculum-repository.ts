import { SUBJECTS } from '@/lib/data/subjects';
import {
  normalizeCurriculumTitle,
  slugifyTurkish,
} from '@/lib/data/curriculum/builder';
import {
  CreateOutcomeInput,
  CreateTopicInput,
  LearningOutcome,
  Subject,
  SubjectSlug,
  Topic,
  Unit,
} from '@/lib/types';

export interface CustomCurriculumStore {
  topics: Topic[];
  outcomes: LearningOutcome[];
}

export interface CurriculumActionResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

const STORAGE_KEY = 'lgs7_custom_curriculum_v1';

const EMPTY_STORE: CustomCurriculumStore = {
  topics: [],
  outcomes: [],
};

export function readCustomCurriculumStore(): CustomCurriculumStore {
  if (typeof window === 'undefined') return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<CustomCurriculumStore>;
    return {
      topics: Array.isArray(parsed.topics) ? parsed.topics : [],
      outcomes: Array.isArray(parsed.outcomes) ? parsed.outcomes : [],
    };
  } catch {
    return EMPTY_STORE;
  }
}

function writeCustomCurriculumStore(store: CustomCurriculumStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Merkezi müfredat ile öğretmen tarafından eklenen özel konu/kazanımları
 * tekrar içermeyecek şekilde birleştirir.
 */
export function mergeSubjectsWithCustom(
  baseSubjects: Subject[],
  custom: CustomCurriculumStore
): Subject[] {
  return baseSubjects.map((subject) => {
    const units: Unit[] = subject.units.map((unit) => {
      const seenTopicKeys = new Set<string>();
      const baseTopics: Topic[] = unit.topics.map((topic) => {
        seenTopicKeys.add(normalizeCurriculumTitle(topic.title));
        const seenOutcomeKeys = new Set<string>();
        const mergedOutcomes: LearningOutcome[] = [];

        (topic.outcomes ?? []).forEach((outcome) => {
          const key = normalizeCurriculumTitle(outcome.text);
          if (!seenOutcomeKeys.has(key)) {
            seenOutcomeKeys.add(key);
            mergedOutcomes.push(outcome);
          }
        });

        custom.outcomes
          .filter(
            (o) =>
              o.subjectSlug === subject.slug &&
              o.unitId === unit.id &&
              o.topicId === topic.id
          )
          .forEach((outcome) => {
            const key = normalizeCurriculumTitle(outcome.text);
            if (!seenOutcomeKeys.has(key)) {
              seenOutcomeKeys.add(key);
              mergedOutcomes.push(outcome);
            }
          });

        return { ...topic, outcomes: mergedOutcomes };
      });

      const extraTopics: Topic[] = [];
      custom.topics
        .filter((t) => t.subjectSlug === subject.slug && t.unitId === unit.id)
        .forEach((topic) => {
          const key = normalizeCurriculumTitle(topic.title);
          if (seenTopicKeys.has(key)) return;
          seenTopicKeys.add(key);

          const seenOutcomeKeys = new Set<string>();
          const topicOutcomes: LearningOutcome[] = [];
          custom.outcomes
            .filter(
              (o) =>
                o.subjectSlug === subject.slug &&
                o.unitId === unit.id &&
                o.topicId === topic.id
            )
            .forEach((outcome) => {
              const outKey = normalizeCurriculumTitle(outcome.text);
              if (!seenOutcomeKeys.has(outKey)) {
                seenOutcomeKeys.add(outKey);
                topicOutcomes.push(outcome);
              }
            });

          extraTopics.push({
            ...topic,
            order: baseTopics.length + extraTopics.length + 1,
            outcomes: topicOutcomes,
          });
        });

      return { ...unit, topics: [...baseTopics, ...extraTopics] };
    });

    const topics = units.flatMap((u) => u.topics);
    const outcomeCount = topics.reduce(
      (sum, topic) => sum + (topic.outcomes?.length ?? 0),
      0
    );

    return {
      ...subject,
      units,
      topics,
      unitCount: units.length,
      topicCount: topics.length,
      outcomeCount,
    };
  });
}

export function getMergedSubjects(custom?: CustomCurriculumStore): Subject[] {
  const store = custom ?? readCustomCurriculumStore();
  return mergeSubjectsWithCustom(SUBJECTS, store);
}

export function getUnitsBySubject(
  subjects: Subject[],
  subjectSlug: SubjectSlug | ''
): Unit[] {
  if (!subjectSlug) return [];
  return subjects.find((s) => s.slug === subjectSlug)?.units ?? [];
}

export function getTopicsByUnit(
  subjects: Subject[],
  subjectSlug: SubjectSlug | '',
  unitId: string
): Topic[] {
  if (!subjectSlug || !unitId) return [];
  const units = getUnitsBySubject(subjects, subjectSlug);
  return units.find((u) => u.id === unitId)?.topics ?? [];
}

export function getOutcomesByTopic(
  subjects: Subject[],
  subjectSlug: SubjectSlug | '',
  unitId: string,
  topicId: string
): LearningOutcome[] {
  if (!subjectSlug || !unitId || !topicId) return [];
  const topics = getTopicsByUnit(subjects, subjectSlug, unitId);
  return topics.find((t) => t.id === topicId)?.outcomes ?? [];
}

/**
 * İleride Firestore koleksiyonlarına bağlanabilecek konu ve kazanım ekleme servisi.
 */
export function addCustomTopic(
  input: CreateTopicInput
): CurriculumActionResult<{ store: CustomCurriculumStore; topic: Topic }> {
  const cleanTitle = input.title.trim().replace(/\s+/g, ' ');
  if (cleanTitle.length < 3) {
    return {
      ok: false,
      error: 'Konu başlığı en az 3 karakter olmalıdır.',
    };
  }

  const currentStore = readCustomCurriculumStore();
  const subjects = mergeSubjectsWithCustom(SUBJECTS, currentStore);
  const unit = getUnitsBySubject(subjects, input.subjectSlug).find(
    (u) => u.id === input.unitId
  );

  if (!unit) {
    return { ok: false, error: 'Geçerli bir ünite/tema seçilmelidir.' };
  }

  const normalized = normalizeCurriculumTitle(cleanTitle);
  const isDuplicate = unit.topics.some(
    (topic) => normalizeCurriculumTitle(topic.title) === normalized
  );

  if (isDuplicate) {
    return {
      ok: false,
      error: 'Bu konu seçili ünite/tema altında zaten kayıtlıdır.',
    };
  }

  const slugPart = slugifyTurkish(cleanTitle).slice(0, 28) || 'konu';
  const newTopic: Topic = {
    id: `${unit.id}-custom-${slugPart}-${Date.now().toString(36)}`,
    subjectSlug: input.subjectSlug,
    unitId: unit.id,
    order: unit.topics.length + 1,
    title: cleanTitle,
    description:
      input.description?.trim() ||
      'Öğretmen yönetimi üzerinden eklenen konu başlığı.',
    source: 'custom',
    outcomes: [],
  };

  const nextStore: CustomCurriculumStore = {
    ...currentStore,
    topics: [...currentStore.topics, newTopic],
  };
  writeCustomCurriculumStore(nextStore);

  return { ok: true, data: { store: nextStore, topic: newTopic } };
}

export function addCustomOutcome(
  input: CreateOutcomeInput
): CurriculumActionResult<{
  store: CustomCurriculumStore;
  outcome: LearningOutcome;
}> {
  const cleanText = input.text.trim().replace(/\s+/g, ' ');
  if (cleanText.length < 8) {
    return {
      ok: false,
      error: 'Kazanım açıklaması en az 8 karakter olmalıdır.',
    };
  }

  const currentStore = readCustomCurriculumStore();
  const subjects = mergeSubjectsWithCustom(SUBJECTS, currentStore);
  const subject = subjects.find((s) => s.slug === input.subjectSlug);
  const unit = subject?.units.find((u) => u.id === input.unitId);
  const topic = unit?.topics.find((t) => t.id === input.topicId);

  if (!subject || !unit || !topic) {
    return {
      ok: false,
      error: 'Geçerli bir ders, ünite ve konu seçilmelidir.',
    };
  }

  const normalized = normalizeCurriculumTitle(cleanText);
  const isDuplicate = (topic.outcomes ?? []).some(
    (outcome) => normalizeCurriculumTitle(outcome.text) === normalized
  );

  if (isDuplicate) {
    return {
      ok: false,
      error: 'Bu kazanım seçili konu altında zaten mevcuttur.',
    };
  }

  const nextOrder = (topic.outcomes?.length ?? 0) + 1;
  const generatedCode = `${subject.code}.7.${unit.order}.${topic.order}.${nextOrder}`;
  const cleanCode = input.code?.trim().toUpperCase() || generatedCode;

  const newOutcome: LearningOutcome = {
    id: `${topic.id}-custom-k-${Date.now().toString(36)}`,
    code: cleanCode,
    subjectSlug: input.subjectSlug,
    unitId: unit.id,
    topicId: topic.id,
    text: cleanText,
    source: 'custom',
    createdAt: new Date().toISOString(),
  };

  const nextStore: CustomCurriculumStore = {
    ...currentStore,
    outcomes: [...currentStore.outcomes, newOutcome],
  };
  writeCustomCurriculumStore(nextStore);

  return { ok: true, data: { store: nextStore, outcome: newOutcome } };
}

export function deleteCustomTopic(topicId: string): CustomCurriculumStore {
  const currentStore = readCustomCurriculumStore();
  const nextStore: CustomCurriculumStore = {
    topics: currentStore.topics.filter((t) => t.id !== topicId),
    outcomes: currentStore.outcomes.filter((o) => o.topicId !== topicId),
  };
  writeCustomCurriculumStore(nextStore);
  return nextStore;
}

export function deleteCustomOutcome(outcomeId: string): CustomCurriculumStore {
  const currentStore = readCustomCurriculumStore();
  const nextStore: CustomCurriculumStore = {
    ...currentStore,
    outcomes: currentStore.outcomes.filter((o) => o.id !== outcomeId),
  };
  writeCustomCurriculumStore(nextStore);
  return nextStore;
}
