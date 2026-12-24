import type {
  FirestoreQuestion,
  FirestoreStudentAnswer,
  FirestoreTestResult,
  WeekDayKey,
  WeeklyPlanItem,
} from '@/lib/firebase/firestore-service';
import { WEEK_DAYS } from '@/lib/firebase/firestore-service';

export interface AutoReviewWeakSubject {
  subjectSlug: string;
  subjectName: string;
  wrongCount: number;
  totalAttempts: number;
  errorRate: number;
}

export interface AutoReviewWeakTopic {
  key: string;
  subjectSlug: string;
  subjectName: string;
  unitTitle?: string;
  topicId?: string;
  topicTitle: string;
  outcomeCode?: string;
  outcomeText?: string;
  wrongCount: number;
  questionIds: string[];
}

export interface AutoReviewRecommendation {
  weakSubjects: AutoReviewWeakSubject[];
  weakTopics: AutoReviewWeakTopic[];
  missingOutcomes: Array<{ code: string; text: string; subjectName: string; wrongCount: number }>;
  suggestedItems: WeeklyPlanItem[];
  dailyLoadAfter: Record<WeekDayKey, number>;
  overloadedWarning: boolean;
}

const WEEKDAY_SLOTS = ['16:30', '17:30', '18:30', '19:30'];
const WEEKEND_SLOTS = ['10:30', '11:30', '14:00', '15:30', '17:00'];

function pickTimeSlot(day: WeekDayKey, indexOnDay: number): string {
  const slots = day === 'sat' || day === 'sun' ? WEEKEND_SLOTS : WEEKDAY_SLOTS;
  return slots[indexOnDay % slots.length] ?? '18:00';
}

export function generateAutoReviewPlan(params: {
  answers: FirestoreStudentAnswer[];
  testResults: FirestoreTestResult[];
  allQuestions: FirestoreQuestion[];
  subjectNameMap: Map<string, string>;
  existingItems: WeeklyPlanItem[];
  dailyDurationMinutes: number;
  dailyMinutesByDay?: Partial<Record<WeekDayKey, number>>;
}): AutoReviewRecommendation {
  const {
    answers,
    testResults,
    allQuestions,
    subjectNameMap,
    existingItems,
    dailyDurationMinutes,
    dailyMinutesByDay,
  } = params;

  const questionById = new Map<string, FirestoreQuestion>();
  for (const q of allQuestions) questionById.set(q.id, q);

  const subjectStats = new Map<
    string,
    { subjectSlug: string; subjectName: string; wrong: number; total: number }
  >();
  const topicMap = new Map<string, AutoReviewWeakTopic>();
  const outcomeMap = new Map<
    string,
    { code: string; text: string; subjectName: string; wrongCount: number }
  >();

  const recordWrongQuestion = (q: FirestoreQuestion | undefined, weight = 1) => {
    if (!q) return;
    const sName = subjectNameMap.get(q.subjectSlug) ?? q.subjectName ?? q.subjectSlug;
    const sEntry = subjectStats.get(q.subjectSlug) ?? {
      subjectSlug: q.subjectSlug,
      subjectName: sName,
      wrong: 0,
      total: 0,
    };
    sEntry.wrong += weight;
    sEntry.total += weight;
    subjectStats.set(q.subjectSlug, sEntry);

    const tTitle = q.topicTitle || q.unitTitle || 'Genel Tekrar';
    const tKey = `${q.subjectSlug}::${q.topicId || tTitle}`;
    const tEntry = topicMap.get(tKey) ?? {
      key: tKey,
      subjectSlug: q.subjectSlug,
      subjectName: sName,
      unitTitle: q.unitTitle,
      topicId: q.topicId,
      topicTitle: tTitle,
      outcomeCode: q.outcomeCode,
      outcomeText: q.outcomeText,
      wrongCount: 0,
      questionIds: [],
    };
    tEntry.wrongCount += weight;
    if (!tEntry.questionIds.includes(q.id)) {
      tEntry.questionIds.push(q.id);
    }
    topicMap.set(tKey, tEntry);

    if (q.outcomeCode || q.outcomeText) {
      const code = q.outcomeCode || 'KAZANIM';
      const oKey = `${q.subjectSlug}::${code}`;
      const oEntry = outcomeMap.get(oKey) ?? {
        code,
        text: q.outcomeText || tTitle,
        subjectName: sName,
        wrongCount: 0,
      };
      oEntry.wrongCount += weight;
      outcomeMap.set(oKey, oEntry);
    }
  };

  // Analyze individual question bank answers
  for (const ans of answers) {
    const q = questionById.get(ans.questionId);
    const sSlug = ans.subjectSlug || q?.subjectSlug || '';
    if (sSlug) {
      const sName = subjectNameMap.get(sSlug) ?? q?.subjectName ?? sSlug;
      const sEntry = subjectStats.get(sSlug) ?? {
        subjectSlug: sSlug,
        subjectName: sName,
        wrong: 0,
        total: 0,
      };
      sEntry.total += Math.max(1, ans.attemptCount || 1);
      if (!ans.isCorrect || ans.needsReview) {
        sEntry.wrong += Math.max(1, ans.wrongCount || 1);
      }
      subjectStats.set(sSlug, sEntry);
    }
    if (!ans.isCorrect || ans.needsReview) {
      recordWrongQuestion(q, Math.max(1, ans.wrongCount || 1));
    }
  }

  // Analyze test results wrong/blank questions
  for (const res of testResults) {
    const ansObj = res.answers ?? {};
    for (const [qId, selected] of Object.entries(ansObj)) {
      const q = questionById.get(qId);
      if (!q) continue;
      if (selected !== q.correctOption) {
        recordWrongQuestion(q, 1);
      }
    }
  }

  const weakSubjects: AutoReviewWeakSubject[] = Array.from(subjectStats.values())
    .filter((s) => s.wrong > 0)
    .map((s) => ({
      subjectSlug: s.subjectSlug,
      subjectName: s.subjectName,
      wrongCount: s.wrong,
      totalAttempts: Math.max(s.total, s.wrong),
      errorRate: Math.round((s.wrong / Math.max(s.total, s.wrong)) * 100),
    }))
    .sort((a, b) => b.wrongCount - a.wrongCount || b.errorRate - a.errorRate);

  const weakTopics = Array.from(topicMap.values())
    .sort((a, b) => b.wrongCount - a.wrongCount)
    .slice(0, 12);

  const missingOutcomes = Array.from(outcomeMap.values())
    .sort((a, b) => b.wrongCount - a.wrongCount)
    .slice(0, 12);

  // Track existing daily load & count per day to avoid overloading
  const dailyLoad: Record<WeekDayKey, number> = {
    mon: 0,
    tue: 0,
    wed: 0,
    thu: 0,
    fri: 0,
    sat: 0,
    sun: 0,
  };
  const dailyCount: Record<WeekDayKey, number> = {
    mon: 0,
    tue: 0,
    wed: 0,
    thu: 0,
    fri: 0,
    sat: 0,
    sun: 0,
  };

  for (const item of existingItems) {
    dailyLoad[item.day] = (dailyLoad[item.day] ?? 0) + (item.durationMinutes || 0);
    dailyCount[item.day] = (dailyCount[item.day] ?? 0) + 1;
  }

  const existingTopicKeys = new Set(
    existingItems.map((i) => `${i.subjectSlug}::${i.topicId || i.topicTitle}`)
  );

  let overloadedWarning = false;
  const suggestedItems: WeeklyPlanItem[] = [];

  for (let idx = 0; idx < weakTopics.length; idx++) {
    const topic = weakTopics[idx];
    if (existingTopicKeys.has(topic.key)) continue;

    // Estimate study duration scaled by wrong count (20 to 45 min)
    const estDuration = Math.min(45, Math.max(20, 15 + topic.wrongCount * 5));

    // Add up to 3 extra related questions from the bank for reinforcement
    const relatedQs = allQuestions
      .filter(
        (q) =>
          q.subjectSlug === topic.subjectSlug &&
          (q.topicId === topic.topicId || q.topicTitle === topic.topicTitle) &&
          !topic.questionIds.includes(q.id)
      )
      .slice(0, 3)
      .map((q) => q.id);

    const attachedQuestions = Array.from(new Set([...topic.questionIds, ...relatedQs])).slice(0, 8);

    // Choose the least loaded day that stays within daily cap; if all exceed, choose least loaded overall
    const orderedDays = [...WEEK_DAYS.map((d) => d.key)].sort((a, b) => {
      const capA = dailyMinutesByDay?.[a] ?? dailyDurationMinutes;
      const capB = dailyMinutesByDay?.[b] ?? dailyDurationMinutes;
      const remA = capA - dailyLoad[a];
      const remB = capB - dailyLoad[b];
      const fitsA = remA >= estDuration ? 1 : 0;
      const fitsB = remB >= estDuration ? 1 : 0;
      if (fitsA !== fitsB) return fitsB - fitsA;
      return dailyLoad[a] - dailyLoad[b];
    });

    const chosenDay = orderedDays[0] ?? 'mon';
    const dayCap = dailyMinutesByDay?.[chosenDay] ?? dailyDurationMinutes;
    if (dailyLoad[chosenDay] + estDuration > dayCap) {
      overloadedWarning = true;
    }

    const slot = pickTimeSlot(chosenDay, dailyCount[chosenDay]);
    dailyLoad[chosenDay] += estDuration;
    dailyCount[chosenDay] += 1;

    suggestedItems.push({
      id: `auto-${Date.now().toString(36)}-${idx}`,
      day: chosenDay,
      subjectSlug: topic.subjectSlug,
      subjectName: topic.subjectName,
      unitTitle: topic.unitTitle,
      topicId: topic.topicId,
      topicTitle: topic.topicTitle,
      outcomeCode: topic.outcomeCode,
      outcomeText: topic.outcomeText,
      questionIds: attachedQuestions,
      durationMinutes: estDuration,
      recommendedTime: slot,
      isAutoReview: true,
      approved: false,
      note: `${topic.wrongCount} yanlış tespit edildi. Önerilen tekrar ve pekiştirme çalışması.`,
    });
  }

  return {
    weakSubjects,
    weakTopics,
    missingOutcomes,
    suggestedItems,
    dailyLoadAfter: dailyLoad,
    overloadedWarning,
  };
}
