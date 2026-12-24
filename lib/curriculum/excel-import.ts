import * as XLSX from 'xlsx';
import { normalizeCurriculumTitle, slugifyTurkish } from '@/lib/data/curriculum/builder';
import type { GradeLevelItem, Subject } from '@/lib/types';

export interface ParsedCurriculumRow {
  rowNumber: number;
  gradeLevel: number;
  subjectInput: string;
  subjectSlug: string;
  unitKind: 'Ünite' | 'Tema';
  unitTitle: string;
  topicTitle: string;
  subtopics: string[];
  outcomeCode: string;
  outcomeText: string;
  errors: string[];
  warnings: string[];
  isDuplicateOutcome: boolean;
}

export interface ParsedCurriculumImport {
  rows: ParsedCurriculumRow[];
  validCount: number;
  errorCount: number;
  duplicateCount: number;
  newUnits: Array<{ id: string; gradeLevel: number; subjectSlug: string; order: number; kind: 'Ünite' | 'Tema'; title: string }>;
  newTopics: Array<{ id: string; gradeLevel: number; subjectSlug: string; unitId: string; title: string; description: string; subtopics: string[] }>;
  newOutcomes: Array<{ id: string; gradeLevel: number; subjectSlug: string; unitId: string; topicId: string; code: string; text: string }>;
}

function normalizeHeader(value: string): string {
  return normalizeCurriculumTitle(value).replace(/[^a-z0-9]/g, '');
}

function resolveSubjectSlug(raw: string, subjectsByGrade: Record<number, Subject[]>, gradeLevel: number): string {
  const clean = normalizeCurriculumTitle(raw);
  if (!clean) return '';
  if (clean.includes('matematik') || clean === 'mat') return 'matematik';
  if (clean.includes('fen')) return 'fen-bilimleri';
  if (clean.includes('turkce') || clean === 'tur') return 'turkce';
  if (clean.includes('sosyal') || clean.includes('inkilap') || clean === 'sb' || clean === 'ita') return 'sosyal-bilgiler';
  if (clean.includes('ingilizce') || clean === 'ing' || clean === 'english') return 'ingilizce';
  if (clean.includes('din') || clean === 'dkab') return 'din-kulturu';

  const gradeSubjects = subjectsByGrade[gradeLevel] ?? [];
  for (const s of gradeSubjects) {
    if (
      normalizeCurriculumTitle(s.name) === clean ||
      normalizeCurriculumTitle(s.shortName) === clean ||
      normalizeCurriculumTitle(s.slug) === clean ||
      normalizeCurriculumTitle(s.code) === clean
    ) {
      return s.slug;
    }
  }
  return slugifyTurkish(raw).slice(0, 48);
}

function parseGradeNumber(raw: string): number {
  const match = raw.match(/\d{1,2}/);
  return match ? Number.parseInt(match[0], 10) : NaN;
}

function splitSubtopics(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw.split(/[;|]+/).map((item) => item.trim()).filter(Boolean).slice(0, 30);
}

function hashShort(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function getCellValue(row: Record<string, unknown>, candidates: string[]): string {
  for (const [key, val] of Object.entries(row)) {
    if (candidates.includes(normalizeHeader(key))) {
      return String(val ?? '').trim();
    }
  }
  return '';
}

export async function parseCurriculumSpreadsheet(
  file: File,
  grades: GradeLevelItem[],
  subjectsByGrade: Record<number, Subject[]>
): Promise<ParsedCurriculumImport> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { rows: [], validCount: 0, errorCount: 0, duplicateCount: 0, newUnits: [], newTopics: [], newOutcomes: [] };
  }

  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheetName], { defval: '' });
  const knownGradeSet = new Set(grades.map((g) => g.level));
  const unitLookup = new Map<string, string>();
  const topicLookup = new Map<string, string>();
  const outcomeLookup = new Set<string>();
  const unitOrderCounters = new Map<string, number>();

  for (const [levelStr, subjects] of Object.entries(subjectsByGrade)) {
    const level = Number(levelStr);
    for (const subject of subjects) {
      unitOrderCounters.set(`${levelStr}|${subject.slug}`, subject.units.length);
      for (const unit of subject.units) {
        unitLookup.set(`${level}|${subject.slug}|${normalizeCurriculumTitle(unit.title)}`, unit.id);
        for (const topic of unit.topics) {
          topicLookup.set(`${unit.id}|${normalizeCurriculumTitle(topic.title)}`, topic.id);
          for (const outcome of topic.outcomes ?? []) {
            outcomeLookup.add(`${topic.id}|${normalizeCurriculumTitle(outcome.text)}`);
          }
        }
      }
    }
  }

  const newUnits: ParsedCurriculumImport['newUnits'] = [];
  const newTopics: ParsedCurriculumImport['newTopics'] = [];
  const newOutcomes: ParsedCurriculumImport['newOutcomes'] = [];

  const rows: ParsedCurriculumRow[] = rawRows.slice(0, 500).map((raw, idx) => {
    const rowNumber = idx + 2;
    const gradeRaw = getCellValue(raw, ['sinif', 'sinifduzeyi', 'grade', 'gradelevel', 'level']);
    const subjectRaw = getCellValue(raw, ['ders', 'dersadi', 'subject', 'subjectname', 'subjectslug']);
    const kindRaw = getCellValue(raw, ['birim', 'tur', 'unitkind', 'kind']);
    const unitTitle = getCellValue(raw, ['unite', 'uniteadi', 'tema', 'unitetema', 'unit', 'unittitle']);
    const topicTitle = getCellValue(raw, ['konu', 'konuadi', 'topic', 'topictitle']);
    const subtopicRaw = getCellValue(raw, ['altkonu', 'altkonular', 'subtopic', 'subtopics']);
    const outcomeCode = getCellValue(raw, ['kazanimkodu', 'kod', 'code', 'outcomecode']);
    const outcomeText = getCellValue(raw, ['kazanim', 'kazanimmetni', 'kazanimaciklamasi', 'outcome', 'outcometext']);

    const errors: string[] = [];
    const warnings: string[] = [];
    const gradeLevel = parseGradeNumber(gradeRaw);

    if (!Number.isFinite(gradeLevel) || gradeLevel < 1 || gradeLevel > 12) errors.push('Geçersiz sınıf düzeyi (1–12 arası olmalı).');
    else if (!knownGradeSet.has(gradeLevel)) warnings.push(`${gradeLevel}. sınıf henüz tanımlı değil; önce Sınıf Yönetimi bölümünden ekleyin.`);

    const subjectSlug = resolveSubjectSlug(subjectRaw, subjectsByGrade, Number.isFinite(gradeLevel) ? gradeLevel : 7);
    if (!subjectSlug || subjectSlug.length < 2) errors.push('Ders adı eksik veya geçersiz.');
    if (unitTitle.length < 2) errors.push('Ünite/Tema adı en az 2 karakter olmalıdır.');
    if (topicTitle && topicTitle.length < 3) errors.push('Konu adı en az 3 karakter olmalıdır.');
    if (outcomeText && outcomeText.length < 8) errors.push('Kazanım metni en az 8 karakter olmalıdır.');

    const unitKind: 'Ünite' | 'Tema' = normalizeCurriculumTitle(kindRaw).includes('tema') ? 'Tema' : 'Ünite';
    const subtopics = splitSubtopics(subtopicRaw);
    let isDuplicateOutcome = false;

    if (errors.length === 0) {
      const uKey = `${gradeLevel}|${subjectSlug}|${normalizeCurriculumTitle(unitTitle)}`;
      let unitId = unitLookup.get(uKey);
      if (!unitId) {
        const countKey = `${gradeLevel}|${subjectSlug}`;
        const nextOrder = (unitOrderCounters.get(countKey) ?? 0) + 1;
        unitOrderCounters.set(countKey, nextOrder);
        unitId = `imp-g${gradeLevel}-${slugifyTurkish(subjectSlug).slice(0, 16)}-u${hashShort(uKey)}`;
        unitLookup.set(uKey, unitId);
        newUnits.push({ id: unitId, gradeLevel, subjectSlug, order: nextOrder, kind: unitKind, title: unitTitle });
      }
      if (topicTitle) {
        const tKey = `${unitId}|${normalizeCurriculumTitle(topicTitle)}`;
        let topicId = topicLookup.get(tKey);
        if (!topicId) {
          topicId = `imp-g${gradeLevel}-t${hashShort(tKey)}`;
          topicLookup.set(tKey, topicId);
          newTopics.push({ id: topicId, gradeLevel, subjectSlug, unitId, title: topicTitle, description: 'Excel / CSV içe aktarma üzerinden eklenen konu.', subtopics });
        }
        if (outcomeText) {
          const oKey = `${topicId}|${normalizeCurriculumTitle(outcomeText)}`;
          if (outcomeLookup.has(oKey)) {
            isDuplicateOutcome = true;
            warnings.push('Bu kazanım zaten kayıtlı; atlanacak.');
          } else {
            outcomeLookup.add(oKey);
            const resolvedCode = outcomeCode.trim().toUpperCase() || `${subjectSlug.slice(0, 3).toUpperCase()}.${gradeLevel}.${hashShort(oKey).slice(0, 4).toUpperCase()}`;
            newOutcomes.push({ id: `imp-g${gradeLevel}-o${hashShort(oKey)}`, gradeLevel, subjectSlug, unitId, topicId, code: resolvedCode, text: outcomeText });
          }
        }
      }
    }

    return { rowNumber, gradeLevel: Number.isFinite(gradeLevel) ? gradeLevel : 0, subjectInput: subjectRaw, subjectSlug, unitKind, unitTitle, topicTitle, subtopics, outcomeCode, outcomeText, errors, warnings, isDuplicateOutcome };
  });

  return { rows, validCount: rows.filter((r) => r.errors.length === 0 && !r.isDuplicateOutcome).length, errorCount: rows.filter((r) => r.errors.length > 0).length, duplicateCount: rows.filter((r) => r.isDuplicateOutcome).length, newUnits, newTopics, newOutcomes };
}

export function downloadCurriculumTemplateCsv(): void {
  const header = ['Sınıf', 'Ders', 'Tür', 'Ünite', 'Konu', 'Alt Konu', 'Kazanım Kodu', 'Kazanım'];
  const samples = [
    ['5', 'Sosyal Bilgiler', 'Ünite', 'Birlikte Yaşamak', 'Grup ve Roller', 'Toplumsal roller; Aile ve okul içi sorumluluklar', 'SB.5.1.1', 'Dâhil olduğu gruplar ve bu gruplardaki rolleri arasındaki ilişkileri çözümleyebilme.'],
    ['6', 'Matematik', 'Ünite', 'Doğal Sayılarla İşlemler', 'Üslü İfadeler', 'Kuvvet kavramı; İşlem önceliği', 'M.6.1.1.1', 'Bir doğal sayının kendisiyle tekrarlı çarpımını üslü ifade olarak yazar ve değerini hesaplar.'],
  ];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const lines = [header, ...samples].map((row) => row.map(escape).join(';')).join('\r\n');
  const blob = new Blob(['\uFEFF' + lines], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mufredat-sablon.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
