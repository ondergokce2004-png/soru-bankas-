import type { FirestoreQuestion, FirestoreStudentAnswer } from '@/lib/firebase/firestore-service';

export interface QuestionSimilarityResult {
  score: number;
  textScore: number;
  sameOutcome: boolean;
  sameTopic: boolean;
  sameSubject: boolean;
  level: 'exact' | 'high' | 'medium' | 'low';
}

export interface SimilarQuestionMatch {
  question: FirestoreQuestion;
  similarity: QuestionSimilarityResult;
}

export interface SimilarPairWarning {
  firstId: string;
  secondId: string;
  firstSnippet: string;
  secondSnippet: string;
  score: number;
  sameOutcome: boolean;
}

const TURKISH_STOPWORDS = new Set([
  've', 'ile', 'bir', 'bu', 'su', 'o', 'da', 'de', 'ki', 'mi', 'mu', 'mı', 'mü',
  'icin', 'gibi', 'kadar', 'daha', 'en', 'cok', 'az', 'gore', 'olan', 'olarak',
  'ise', 'ama', 'fakat', 'lakin', 'ancak', 'veya', 'ya', 'hem', 'ne', 'hangi',
  'hangisi', 'hangileri', 'asagidakilerden', 'yukaridaki', 'verilen', 'verilmistir',
  'gore', 'olduguna', 'olur', 'olmaz', 'kac', 'kactir', 'nasil', 'neden', 'ne',
  'buna', 'bunun', 'bunlar', 'sunlar', 'onlar', 'her', 'bazi', 'tum', 'butun',
  'yalniz', 'sadece', 'dir', 'tir', 'dur', 'tur', 'ise', 'idi', 'imis', 'var', 'yok',
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were',
]);

function normalizeTurkishText(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): Set<string> {
  const normalized = normalizeTurkishText(text);
  const tokens = new Set<string>();
  for (const part of normalized.split(' ')) {
    if (!part) continue;
    if (part.length < 2 && !/\d/.test(part)) continue;
    if (TURKISH_STOPWORDS.has(part)) continue;
    tokens.add(part);
  }
  return tokens;
}

function buildBigrams(text: string): Set<string> {
  const normalized = normalizeTurkishText(text).replace(/\s+/g, ' ');
  const bigrams = new Set<string>();
  if (normalized.length < 3) return bigrams;
  const words = normalized.split(' ').filter((w) => w.length >= 2 && !TURKISH_STOPWORDS.has(w));
  for (let i = 0; i < words.length - 1; i += 1) {
    bigrams.add(`${words[i]}_${words[i + 1]}`);
  }
  return bigrams;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  a.forEach((item) => {
    if (b.has(item)) intersection += 1;
  });
  const union = a.size + b.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function dice(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  a.forEach((item) => {
    if (b.has(item)) intersection += 1;
  });
  return (2 * intersection) / (a.size + b.size);
}

function hasSameOutcome(a: FirestoreQuestion, b: FirestoreQuestion): boolean {
  if (a.outcomeId && b.outcomeId && a.outcomeId === b.outcomeId) return true;
  if (a.outcomeCode && b.outcomeCode) {
    const ca = normalizeTurkishText(a.outcomeCode);
    const cb = normalizeTurkishText(b.outcomeCode);
    if (ca.length >= 3 && ca === cb) return true;
  }
  return false;
}

export function computeQuestionSimilarity(
  a: FirestoreQuestion,
  b: FirestoreQuestion
): QuestionSimilarityResult {
  if (a.id === b.id) {
    return { score: 1, textScore: 1, sameOutcome: true, sameTopic: true, sameSubject: true, level: 'exact' };
  }

  const sameSubject = a.subjectSlug === b.subjectSlug;
  const sameTopic = sameSubject && Boolean(a.topicId) && a.topicId === b.topicId;
  const sameOutcome = sameSubject && hasSameOutcome(a, b);

  const aPromptNorm = normalizeTurkishText(a.prompt);
  const bPromptNorm = normalizeTurkishText(b.prompt);
  if (aPromptNorm.length >= 10 && aPromptNorm === bPromptNorm) {
    return { score: 1, textScore: 1, sameOutcome, sameTopic, sameSubject, level: 'exact' };
  }

  const aTokens = tokenize(`${a.prompt} ${a.optionA} ${a.optionB} ${a.optionC} ${a.optionD}`);
  const bTokens = tokenize(`${b.prompt} ${b.optionA} ${b.optionB} ${b.optionC} ${b.optionD}`);
  const promptTokA = tokenize(a.prompt);
  const promptTokB = tokenize(b.prompt);
  const bigramA = buildBigrams(a.prompt);
  const bigramB = buildBigrams(b.prompt);

  const tokenScore = dice(aTokens, bTokens);
  const promptScore = jaccard(promptTokA, promptTokB);
  const bigramScore = jaccard(bigramA, bigramB);

  const textScore = Math.min(1, promptScore * 0.5 + tokenScore * 0.35 + bigramScore * 0.15);

  let boost = 0;
  if (sameOutcome) boost += 0.22;
  else if (sameTopic) boost += 0.08;

  const score = Math.min(1, textScore + (textScore >= 0.18 ? boost : sameOutcome ? 0.14 : 0));

  let level: QuestionSimilarityResult['level'] = 'low';
  if (score >= 0.82 || textScore >= 0.78) level = 'exact';
  else if (score >= 0.55 || (sameOutcome && textScore >= 0.36)) level = 'high';
  else if (score >= 0.34 || (sameOutcome && textScore >= 0.22)) level = 'medium';

  return { score, textScore, sameOutcome, sameTopic, sameSubject, level };
}

export function findSimilarQuestions(
  target: FirestoreQuestion,
  pool: FirestoreQuestion[],
  options?: { minScore?: number; maxResults?: number; includeSameOutcomeFallback?: boolean }
): SimilarQuestionMatch[] {
  const minScore = options?.minScore ?? 0.34;
  const maxResults = options?.maxResults ?? 25;

  const matches: SimilarQuestionMatch[] = [];
  for (const candidate of pool) {
    if (candidate.id === target.id) continue;
    const similarity = computeQuestionSimilarity(target, candidate);
    if (similarity.score >= minScore || (similarity.sameOutcome && similarity.textScore >= 0.2)) {
      matches.push({ question: candidate, similarity });
    }
  }

  matches.sort((a, b) => b.similarity.score - a.similarity.score);

  if (matches.length === 0 && options?.includeSameOutcomeFallback) {
    const fallback = pool
      .filter((q) => q.id !== target.id && (hasSameOutcome(target, q) || (target.subjectSlug === q.subjectSlug && target.topicId === q.topicId)))
      .slice(0, maxResults)
      .map((question) => ({
        question,
        similarity: computeQuestionSimilarity(target, question),
      }));
    return fallback.sort((a, b) => b.similarity.score - a.similarity.score);
  }

  return matches.slice(0, maxResults);
}

/**
 * Öğrencinin zaten doğru çözdüğü bir soruya çok benzeyen (aynı kazanımı ölçen ve metin benzerliği yüksek)
 * diğer soru kimliklerini döndürür.
 */
export function buildCorrectlySolvedSimilarMap(
  questions: FirestoreQuestion[],
  answersByQuestionId: Map<string, FirestoreStudentAnswer>,
  threshold = 0.55
): Map<string, { sourceQuestionId: string; score: number; sameOutcome: boolean }> {
  const result = new Map<string, { sourceQuestionId: string; score: number; sameOutcome: boolean }>();
  const correctlySolved = questions.filter((q) => answersByQuestionId.get(q.id)?.isCorrect === true);
  if (correctlySolved.length === 0) return result;

  for (const candidate of questions) {
    if (answersByQuestionId.has(candidate.id)) continue;
    for (const solved of correctlySolved) {
      if (solved.subjectSlug !== candidate.subjectSlug) continue;
      const sim = computeQuestionSimilarity(solved, candidate);
      const isVerySimilar = sim.score >= threshold || (sim.sameOutcome && sim.textScore >= 0.36);
      if (isVerySimilar) {
        const existing = result.get(candidate.id);
        if (!existing || sim.score > existing.score) {
          result.set(candidate.id, {
            sourceQuestionId: solved.id,
            score: sim.score,
            sameOutcome: sim.sameOutcome,
          });
        }
      }
    }
  }

  return result;
}

export function findSimilarPairsInSelection(
  selectedQuestions: FirestoreQuestion[],
  threshold = 0.56
): SimilarPairWarning[] {
  const warnings: SimilarPairWarning[] = [];
  for (let i = 0; i < selectedQuestions.length; i += 1) {
    for (let j = i + 1; j < selectedQuestions.length; j += 1) {
      const a = selectedQuestions[i];
      const b = selectedQuestions[j];
      if (a.subjectSlug !== b.subjectSlug) continue;
      const sim = computeQuestionSimilarity(a, b);
      if (sim.score >= threshold || (sim.sameOutcome && sim.textScore >= 0.38)) {
        warnings.push({
          firstId: a.id,
          secondId: b.id,
          firstSnippet: a.prompt.slice(0, 70),
          secondSnippet: b.prompt.slice(0, 70),
          score: sim.score,
          sameOutcome: sim.sameOutcome,
        });
      }
    }
  }
  return warnings.sort((a, b) => b.score - a.score).slice(0, 12);
}
