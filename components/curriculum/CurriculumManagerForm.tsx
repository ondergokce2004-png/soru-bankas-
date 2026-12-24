'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Info,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  addCustomOutcome,
  addCustomTopic,
  deleteCustomOutcome,
  deleteCustomTopic,
  getTopicsByUnit,
  getUnitsBySubject,
} from '@/lib/services/curriculum-repository';
import { Subject, SubjectSlug } from '@/lib/types';

interface CurriculumManagerFormProps {
  subjects: Subject[];
  defaultSubjectSlug?: SubjectSlug;
  onUpdated: () => void;
}

export default function CurriculumManagerForm({
  subjects,
  defaultSubjectSlug,
  onUpdated,
}: CurriculumManagerFormProps) {
  const [mode, setMode] = useState<'topic' | 'outcome'>('topic');
  const initialSubject = defaultSubjectSlug ?? subjects[0]?.slug ?? 'matematik';
  const [subjectSlug, setSubjectSlug] = useState<SubjectSlug>(initialSubject);
  const units = getUnitsBySubject(subjects, subjectSlug);
  const [unitId, setUnitId] = useState<string>(units[0]?.id ?? '');
  const activeUnitId = units.some((u) => u.id === unitId)
    ? unitId
    : units[0]?.id ?? '';
  const topics = getTopicsByUnit(subjects, subjectSlug, activeUnitId);
  const [topicId, setTopicId] = useState<string>(topics[0]?.id ?? '');
  const activeTopicId = topics.some((t) => t.id === topicId)
    ? topicId
    : topics[0]?.id ?? '';

  const [topicTitle, setTopicTitle] = useState('');
  const [topicDescription, setTopicDescription] = useState('');
  const [outcomeCode, setOutcomeCode] = useState('');
  const [outcomeText, setOutcomeText] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubjectChange = (nextSlug: SubjectSlug) => {
    setSubjectSlug(nextSlug);
    const nextUnits = getUnitsBySubject(subjects, nextSlug);
    const nextUnitId = nextUnits[0]?.id ?? '';
    setUnitId(nextUnitId);
    const nextTopics = getTopicsByUnit(subjects, nextSlug, nextUnitId);
    setTopicId(nextTopics[0]?.id ?? '');
    setError(null);
    setSuccess(null);
  };

  const handleUnitChange = (nextUnitId: string) => {
    setUnitId(nextUnitId);
    const nextTopics = getTopicsByUnit(subjects, subjectSlug, nextUnitId);
    setTopicId(nextTopics[0]?.id ?? '');
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (mode === 'topic') {
      const result = addCustomTopic({
        subjectSlug,
        unitId: activeUnitId,
        title: topicTitle,
        description: topicDescription,
      });

      if (!result.ok) {
        setError(result.error ?? 'Konu eklenemedi.');
        return;
      }

      setTopicTitle('');
      setTopicDescription('');
      setSuccess(`"${result.data?.topic.title}" konusu başarıyla eklendi.`);
      onUpdated();
      return;
    }

    const result = addCustomOutcome({
      subjectSlug,
      unitId: activeUnitId,
      topicId: activeTopicId,
      code: outcomeCode,
      text: outcomeText,
    });

    if (!result.ok) {
      setError(result.error ?? 'Kazanım eklenemedi.');
      return;
    }

    setOutcomeCode('');
    setOutcomeText('');
    setSuccess(`"${result.data?.outcome.code}" kodlu kazanım başarıyla eklendi.`);
    onUpdated();
  };

  const customEntries = subjects.flatMap((subject) =>
    subject.units.flatMap((unit) => [
      ...unit.topics
        .filter((t) => t.source === 'custom')
        .map((t) => ({
          kind: 'topic' as const,
          id: t.id,
          label: t.title,
          path: `${subject.shortName} · ${unit.title}`,
        })),
      ...unit.topics.flatMap((t) =>
        (t.outcomes ?? [])
          .filter((o) => o.source === 'custom')
          .map((o) => ({
            kind: 'outcome' as const,
            id: o.id,
            label: `${o.code} — ${o.text}`,
            path: `${subject.shortName} · ${unit.title} · ${t.title}`,
          }))
      ),
    ])
  );

  return (
    <div className="space-y-6">
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
              Yeni Konu veya Kazanım Ekle
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Aynı konu veya kazanımın birden fazla kez eklenmesi otomatik olarak
              engellenir.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Ekleme türü"
            className="inline-flex p-1 rounded-lg bg-slate-100 self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'topic'}
              onClick={() => {
                setMode('topic');
                setError(null);
                setSuccess(null);
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'topic'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Konu Ekle
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'outcome'}
              onClick={() => {
                setMode('outcome');
                setError(null);
                setSuccess(null);
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'outcome'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Kazanım Ekle
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="mgr-subject"
                className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
              >
                Ders
              </label>
              <div className="relative">
                <select
                  id="mgr-subject"
                  value={subjectSlug}
                  onChange={(e) =>
                    handleSubjectChange(e.target.value as SubjectSlug)
                  }
                  className="w-full appearance-none min-h-[44px] pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                >
                  {subjects.map((subject) => (
                    <option key={subject.slug} value={subject.slug}>
                      {subject.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="mgr-unit"
                className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
              >
                Ünite / Tema
              </label>
              <div className="relative">
                <select
                  id="mgr-unit"
                  value={activeUnitId}
                  onChange={(e) => handleUnitChange(e.target.value)}
                  className="w-full appearance-none min-h-[44px] pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                >
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.order}. {unit.title}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            {mode === 'outcome' && (
              <div>
                <label
                  htmlFor="mgr-topic"
                  className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                >
                  Konu
                </label>
                <div className="relative">
                  <select
                    id="mgr-topic"
                    value={activeTopicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="w-full appearance-none min-h-[44px] pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  >
                    {topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>
            )}
          </div>

          {mode === 'topic' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="mgr-topic-title"
                  className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                >
                  Konu Başlığı
                </label>
                <input
                  id="mgr-topic-title"
                  type="text"
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                  placeholder="Örn: Orantı Problemleri Uygulamaları"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="mgr-topic-desc"
                  className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                >
                  Kısa Açıklama (İsteğe bağlı)
                </label>
                <input
                  id="mgr-topic-desc"
                  type="text"
                  value={topicDescription}
                  onChange={(e) => setTopicDescription(e.target.value)}
                  placeholder="Konunun kapsamı hakkında kısa not"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label
                  htmlFor="mgr-outcome-code"
                  className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                >
                  Kazanım Kodu (İsteğe bağlı)
                </label>
                <input
                  id="mgr-outcome-code"
                  type="text"
                  value={outcomeCode}
                  onChange={(e) => setOutcomeCode(e.target.value)}
                  placeholder="Otomatik üretilir"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              <div className="md:col-span-9">
                <label
                  htmlFor="mgr-outcome-text"
                  className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                >
                  Kazanım Açıklaması
                </label>
                <input
                  id="mgr-outcome-text"
                  type="text"
                  value={outcomeText}
                  onChange={(e) => setOutcomeText(e.target.value)}
                  placeholder="Örn: Günlük yaşam problemlerinde doğru ve ters orantıyı ayırt eder."
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="flex items-start gap-2 text-xs text-slate-500 max-w-xl">
              <Info className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Eklenen başlıklar şu an tarayıcı hafızasında saklanır ve sonraki
                aşamalarda öğretmen paneli üzerinden Firebase veritabanına
                aktarılmaya hazır yapıdadır.
              </span>
            </p>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{mode === 'topic' ? 'Konu Ekle' : 'Kazanım Ekle'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Custom items list */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h4 className="font-display text-base font-bold text-[#0B1F3A]">
            Eklenen Özel Konu ve Kazanımlar
          </h4>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {customEntries.length} Kayıt
          </span>
        </div>

        {customEntries.length === 0 ? (
          <p className="py-6 text-sm text-slate-500">
            Henüz öğretmen tarafından eklenmiş özel bir konu veya kazanım
            bulunmuyor.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {customEntries.map((entry) => (
              <li
                key={entry.id}
                className="py-3.5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0B1F3A] break-words">
                    {entry.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {entry.kind === 'topic' ? 'Özel Konu' : 'Özel Kazanım'} ·{' '}
                    {entry.path}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (entry.kind === 'topic') {
                      deleteCustomTopic(entry.id);
                    } else {
                      deleteCustomOutcome(entry.id);
                    }
                    onUpdated();
                  }}
                  aria-label="Kaydı sil"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
