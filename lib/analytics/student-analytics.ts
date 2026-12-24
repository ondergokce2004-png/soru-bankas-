import type {
  FirestoreQuestion,
  FirestoreStudentAnswer,
  FirestoreTestResult,
  QuestionDifficultyKey,
} from '@/lib/firebase/firestore-service';
import type { Subject, SubjectSlug } from '@/lib/types';

export interface PerformanceBucket {
  key: string;
  label: string;
  subLabel?: string;
  subjectSlug?: SubjectSlug;
  unitId?: string;
  topicId?: string;
  solved: number;
  correct: number;
  wrong: number;
  blank: number;
  successPercent: number;
}

export interface DifficultyPerformance {
  key: QuestionDifficultyKey;
  label: string;
  solved: number;
  correct: number;
  wrong: number;
  successPercent: number;
}

export interface TestTimelinePoint {
  id: string;
  title: string;
  dateLabel: string;
  timestampMs: number;
  scorePercent: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  totalQuestions: number;
}

export interface DailyProgressPoint {
  dateKey: string;
  dateLabel: string;
  solved: number;
  correct: number;
  wrong: number;
  successPercent: number;
}

export interface WrongQuestionEntry {
  question: FirestoreQuestion;
  answer: FirestoreStudentAnswer;
  subjectName: string;
  unitTitle: string;
  topicTitle: string;
  outcomeLabel?: string;
}

export interface StudentAnalyticsSummary {
  totalSolved: number;
  totalAttempts: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  successPercent: number;
  testsCompleted: number;
  testAverageScore: number | null;
  testTotalCorrect: number;
  testTotalWrong: number;
  testTotalQuestions: number;
  bySubject: PerformanceBucket[];
  byUnit: PerformanceBucket[];
  byTopic: PerformanceBucket[];
  byOutcome: PerformanceBucket[];
  byDifficulty: DifficultyPerformance[];
  strongestTopics: PerformanceBucket[];
  weakestTopics: PerformanceBucket[];
  testTimeline: TestTimelinePoint[];
  dailyTimeline: DailyProgressPoint[];
  wrongQuestions: WrongQuestionEntry[];
  pendingReviewCount: number;
}

function calcPercent(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeStudentAnalytics(
  subjects: Subject[],
  questions: FirestoreQuestion[],
  answers: FirestoreStudentAnswer[],
  testResults: FirestoreTestResult[]
): StudentAnalyticsSummary {
  const questionById = new Map<string, FirestoreQuestion>();
  questions.forEach((q) => questionById.set(q.id, q));

  const subjectNameBySlug = new Map<string, string>();
  const unitTitleByKey = new Map<string, string>();
  const topicTitleByKey = new Map<string, string>();
  const outcomeById = new Map<string, { code: string; text: string }>();

  subjects.forEach((subject) => {
    subjectNameBySlug.set(subject.slug, subject.name);
    subject.units.forEach((unit) => {
      unitTitleByKey.set(`${subject.slug}::${unit.id}`, unit.title);
      unit.topics.forEach((topic) => {
        topicTitleByKey.set(`${subject.slug}::${unit.id}::${topic.id}`, topic.title);
        (topic.outcomes ?? []).forEach((outcome) => {
          outcomeById.set(outcome.id, { code: outcome.code, text: outcome.text });
        });
      });
    });
  });

  // Gerçek soru-bazlı cevaplar (users/{uid}/answers)
  let totalSolved = 0;
  let totalAttempts = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let pendingReviewCount = 0;

  const subjectBuckets = new Map<string, PerformanceBucket>();
  subjects.forEach((subject) => {
    subjectBuckets.set(subject.slug, {
      key: subject.slug,
      label: subject.name,
      subjectSlug: subject.slug,
      solved: 0,
      correct: 0,
      wrong: 0,
      blank: 0,
      successPercent: 0,
    });
  });

  const unitBuckets = new Map<string, PerformanceBucket>();
  const topicBuckets = new Map<string, PerformanceBucket>();
  const outcomeBuckets = new Map<string, PerformanceBucket>();

  const diffMap: Record<QuestionDifficultyKey, DifficultyPerformance> = {
    easy: { key: 'easy', label: 'Kolay', solved: 0, correct: 0, wrong: 0, successPercent: 0 },
    medium: { key: 'medium', label: 'Orta', solved: 0, correct: 0, wrong: 0, successPercent: 0 },
    hard: { key: 'hard', label: 'Zor', solved: 0, correct: 0, wrong: 0, successPercent: 0 },
  };

  const dailyBuckets = new Map<string, DailyProgressPoint>();
  const wrongQuestions: WrongQuestionEntry[] = [];

  answers.forEach((answer) => {
    const linkedQuestion = questionById.get(answer.questionId);
    totalSolved += 1;
    totalAttempts += Math.max(1, answer.attemptCount || 1);
    if (answer.isCorrect) correctCount += 1;
    else wrongCount += 1;
    if (answer.needsReview) pendingReviewCount += 1;

    const subjectName =
      subjectNameBySlug.get(answer.subjectSlug) ??
      linkedQuestion?.subjectName ??
      answer.subjectSlug;

    const unitTitle =
      unitTitleByKey.get(`${answer.subjectSlug}::${answer.unitId}`) ??
      linkedQuestion?.unitTitle ??
      answer.unitId;

    const topicTitle =
      topicTitleByKey.get(`${answer.subjectSlug}::${answer.unitId}::${answer.topicId}`) ??
      linkedQuestion?.topicTitle ??
      answer.topicId;

    // Ders
    const sKey = answer.subjectSlug;
    let sBucket = subjectBuckets.get(sKey);
    if (!sBucket) {
      sBucket = {
        key: sKey,
        label: subjectName,
        subjectSlug: answer.subjectSlug,
        solved: 0,
        correct: 0,
        wrong: 0,
        blank: 0,
        successPercent: 0,
      };
      subjectBuckets.set(sKey, sBucket);
    }
    sBucket.solved += 1;
    if (answer.isCorrect) sBucket.correct += 1;
    else sBucket.wrong += 1;

    // Ünite
    const uKey = `${answer.subjectSlug}::${answer.unitId}`;
    let uBucket = unitBuckets.get(uKey);
    if (!uBucket) {
      uBucket = {
        key: uKey,
        label: unitTitle,
        subLabel: subjectName,
        subjectSlug: answer.subjectSlug,
        unitId: answer.unitId,
        solved: 0,
        correct: 0,
        wrong: 0,
        blank: 0,
        successPercent: 0,
      };
      unitBuckets.set(uKey, uBucket);
    }
    uBucket.solved += 1;
    if (answer.isCorrect) uBucket.correct += 1;
    else uBucket.wrong += 1;

    // Konu
    const tKey = `${answer.subjectSlug}::${answer.unitId}::${answer.topicId}`;
    let tBucket = topicBuckets.get(tKey);
    if (!tBucket) {
      tBucket = {
        key: tKey,
        label: topicTitle,
        subLabel: `${subjectName} · ${unitTitle}`,
        subjectSlug: answer.subjectSlug,
        unitId: answer.unitId,
        topicId: answer.topicId,
        solved: 0,
        correct: 0,
        wrong: 0,
        blank: 0,
        successPercent: 0,
      };
      topicBuckets.set(tKey, tBucket);
    }
    tBucket.solved += 1;
    if (answer.isCorrect) tBucket.correct += 1;
    else tBucket.wrong += 1;

    // Kazanım (soru kaydından)
    const outcomeId = linkedQuestion?.outcomeId;
    const outcomeMeta = outcomeId ? outcomeById.get(outcomeId) : undefined;
    const outcomeCode = linkedQuestion?.outcomeCode || outcomeMeta?.code || '';
    const outcomeText = linkedQuestion?.outcomeText || outcomeMeta?.text || '';
    if (outcomeId || outcomeCode) {
      const oKey = outcomeId || outcomeCode;
      let oBucket = outcomeBuckets.get(oKey);
      if (!oBucket) {
        oBucket = {
          key: oKey,
          label: outcomeCode ? `${outcomeCode}` : topicTitle,
          subLabel: outcomeText || `${subjectName} · ${topicTitle}`,
          subjectSlug: answer.subjectSlug,
          unitId: answer.unitId,
          topicId: answer.topicId,
          solved: 0,
          correct: 0,
          wrong: 0,
          blank: 0,
          successPercent: 0,
        };
        outcomeBuckets.set(oKey, oBucket);
      }
      oBucket.solved += 1;
      if (answer.isCorrect) oBucket.correct += 1;
      else oBucket.wrong += 1;
    }

    // Zorluk seviyesi
    const diff = diffMap[answer.difficulty] ?? diffMap.medium;
    diff.solved += 1;
    if (answer.isCorrect) diff.correct += 1;
    else diff.wrong += 1;

    // Günlük zaman çizelgesi
    const updatedDate = answer.updatedAt?.toDate ? answer.updatedAt.toDate() : answer.createdAt?.toDate ? answer.createdAt.toDate() : null;
    if (updatedDate) {
      const dk = getDateKey(updatedDate);
      let dBucket = dailyBuckets.get(dk);
      if (!dBucket) {
        dBucket = {
          dateKey: dk,
          dateLabel: updatedDate.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }),
          solved: 0,
          correct: 0,
          wrong: 0,
          successPercent: 0,
        };
        dailyBuckets.set(dk, dBucket);
      }
      dBucket.solved += 1;
      if (answer.isCorrect) dBucket.correct += 1;
      else dBucket.wrong += 1;
    }

    // Yanlış sorular listesi
    if ((answer.needsReview || answer.wrongCount > 0) && linkedQuestion) {
      wrongQuestions.push({
        question: linkedQuestion,
        answer,
        subjectName,
        unitTitle,
        topicTitle,
        outcomeLabel: outcomeCode || undefined,
      });
    }
  });

  // Gerçek test sonuçlarından boş sayısı & zaman gelişimi
  let blankCount = 0;
  let testTotalCorrect = 0;
  let testTotalWrong = 0;
  let testTotalQuestions = 0;
  let scoreSum = 0;

  const testTimeline: TestTimelinePoint[] = [];

  testResults.forEach((res) => {
    blankCount += Math.max(0, res.blankCount || 0);
    testTotalCorrect += Math.max(0, res.correctCount || 0);
    testTotalWrong += Math.max(0, res.wrongCount || 0);
    testTotalQuestions += Math.max(0, res.totalQuestions || 0);
    scoreSum += res.scorePercent || 0;

    const dt = res.submittedAt?.toDate ? res.submittedAt.toDate() : null;
    testTimeline.push({
      id: res.id,
      title: res.testTitle,
      dateLabel: dt ? dt.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }) : '—',
      timestampMs: dt ? dt.getTime() : 0,
      scorePercent: res.scorePercent,
      correctCount: res.correctCount,
      wrongCount: res.wrongCount,
      blankCount: res.blankCount,
      totalQuestions: res.totalQuestions,
    });
  });

  testTimeline.sort((a, b) => a.timestampMs - b.timestampMs);

  const finalize = (buckets: Iterable<PerformanceBucket>): PerformanceBucket[] =>
    Array.from(buckets).map((b) => ({
      ...b,
      successPercent: calcPercent(b.correct, b.solved),
    }));

  const bySubject = finalize(subjectBuckets.values());
  const byUnit = finalize(unitBuckets.values()).sort((a, b) => b.solved - a.solved || b.successPercent - a.successPercent);
  const byTopic = finalize(topicBuckets.values()).sort((a, b) => b.solved - a.solved || b.successPercent - a.successPercent);
  const byOutcome = finalize(outcomeBuckets.values()).sort((a, b) => a.successPercent - b.successPercent || b.wrong - a.wrong);

  const byDifficulty: DifficultyPerformance[] = (['easy', 'medium', 'hard'] as const).map((k) => {
    const d = diffMap[k];
    return { ...d, successPercent: calcPercent(d.correct, d.solved) };
  });

  const dailyTimeline = Array.from(dailyBuckets.values())
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .map((d) => ({ ...d, successPercent: calcPercent(d.correct, d.solved) }));

  const strongestTopics = byTopic
    .filter((t) => t.solved >= 1 && t.successPercent >= 60)
    .sort((a, b) => b.successPercent - a.successPercent || b.solved - a.solved)
    .slice(0, 6);

  const weakestTopics = byTopic
    .filter((t) => t.wrong > 0 || t.successPercent < 60)
    .sort((a, b) => a.successPercent - b.successPercent || b.wrong - a.wrong)
    .slice(0, 6);

  wrongQuestions.sort((a, b) => {
    if (a.answer.needsReview !== b.answer.needsReview) return a.answer.needsReview ? -1 : 1;
    return (b.answer.wrongCount || 0) - (a.answer.wrongCount || 0);
  });

  return {
    totalSolved,
    totalAttempts,
    correctCount,
    wrongCount,
    blankCount,
    successPercent: calcPercent(correctCount, totalSolved),
    testsCompleted: testResults.length,
    testAverageScore: testResults.length > 0 ? Math.round(scoreSum / testResults.length) : null,
    testTotalCorrect,
    testTotalWrong,
    testTotalQuestions,
    bySubject,
    byUnit,
    byTopic,
    byOutcome,
    byDifficulty,
    strongestTopics,
    weakestTopics,
    testTimeline,
    dailyTimeline,
    wrongQuestions,
    pendingReviewCount,
  };
}
