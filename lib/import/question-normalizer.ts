/**
 * Türkçe duyarlı metin normalizasyonu ve tekrar / benzer soru tespit yardımcıları.
 */

export function normalizeQuestionPrompt(raw: string): string {
  return raw
    .toLocaleLowerCase('tr-TR')
    // Baştaki "1.", "Soru 2:", "12)" gibi numaralandırmaları kaldır
    .replace(/^\s*(?:soru\s*\d+\s*[:.)-]|\d+\s*[.):-])\s*/i, '')
    // Görsel yer tutucularını temizle
    .replace(/\[\[\s*gorsel_\d+\s*\]\]/gi, ' ')
    // Noktalama ve fazla boşlukları sadeleştir
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizePrompt(normalized: string): Set<string> {
  const words = normalized
    .split(' ')
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);
  return new Set(words);
}

export function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  setA.forEach((token) => {
    if (setB.has(token)) intersection += 1;
  });
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface ExistingPromptCandidate {
  id: string;
  prompt: string;
  label?: string;
}

export interface DuplicateMatchResult {
  isDuplicate: boolean;
  reason?: string;
  similarity: number;
}

export function findDuplicateMatch(
  candidatePrompt: string,
  existingList: ExistingPromptCandidate[],
  threshold = 0.78
): DuplicateMatchResult {
  const normalizedCandidate = normalizeQuestionPrompt(candidatePrompt);
  if (normalizedCandidate.length < 18) {
    return { isDuplicate: false, similarity: 0 };
  }
  const candidateTokens = tokenizePrompt(normalizedCandidate);

  let bestScore = 0;
  let bestReason: string | undefined;

  for (const item of existingList) {
    const normalizedItem = normalizeQuestionPrompt(item.prompt);
    if (normalizedItem.length < 18) continue;

    if (normalizedItem === normalizedCandidate) {
      return {
        isDuplicate: true,
        similarity: 1,
        reason: item.label
          ? `Bu soru "${item.label}" ile birebir aynı görünüyor.`
          : 'Mevcut soru bankasında birebir aynı soru tespit edildi.',
      };
    }

    const score = jaccardSimilarity(candidateTokens, tokenizePrompt(normalizedItem));
    if (score >= threshold && score > bestScore) {
      bestScore = score;
      bestReason = item.label
        ? `"${item.label}" ile %${Math.round(score * 100)} benzerlik tespit edildi.`
        : `Mevcut bir soruyla %${Math.round(score * 100)} benzerlik tespit edildi.`;
    }
  }

  return bestReason
    ? { isDuplicate: true, reason: bestReason, similarity: bestScore }
    : { isDuplicate: false, similarity: bestScore };
}
