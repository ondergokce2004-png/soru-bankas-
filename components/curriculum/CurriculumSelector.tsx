'use client';

import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  RotateCcw,
} from 'lucide-react';
import { useCurriculum } from '@/hooks/use-curriculum';
import {
  getOutcomesByTopic,
  getTopicsByUnit,
  getUnitsBySubject,
} from '@/lib/services/curriculum-repository';
import { CurriculumSelection, SubjectSlug } from '@/lib/types';
import CurriculumManagerForm from './CurriculumManagerForm';

interface CurriculumSelectorProps {
  initialSubject?: SubjectSlug;
  allowManage?: boolean;
  onSelectionChange?: (selection: CurriculumSelection) => void;
}

export default function CurriculumSelector({
  initialSubject,
  allowManage = true,
  onSelectionChange,
}: CurriculumSelectorProps) {
  const { subjects, stats, refresh } = useCurriculum();
  const [activeTab, setActiveTab] = useState<'selector' | 'manage'>('selector');

  const defaultSubject = initialSubject ?? subjects[0]?.slug ?? 'matematik';
  const [selectedSubject, setSelectedSubject] =
    useState<SubjectSlug>(defaultSubject);

  const units = getUnitsBySubject(subjects, selectedSubject);
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    units[0]?.id ?? ''
  );
  const activeUnitId = units.some((u) => u.id === selectedUnitId)
    ? selectedUnitId
    : units[0]?.id ?? '';

  const topics = getTopicsByUnit(subjects, selectedSubject, activeUnitId);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    topics[0]?.id ?? ''
  );
  const activeTopicId = topics.some((t) => t.id === selectedTopicId)
    ? selectedTopicId
    : topics[0]?.id ?? '';

  const outcomes = getOutcomesByTopic(
    subjects,
    selectedSubject,
    activeUnitId,
    activeTopicId
  );
  const [selectedOutcomeId, setSelectedOutcomeId] = useState<string>('');
  const activeOutcomeId = outcomes.some((o) => o.id === selectedOutcomeId)
    ? selectedOutcomeId
    : outcomes[0]?.id ?? '';

  const [copied, setCopied] = useState(false);

  const currentSubject = subjects.find((s) => s.slug === selectedSubject);
  const currentUnit = units.find((u) => u.id === activeUnitId);
  const currentTopic = topics.find((t) => t.id === activeTopicId);
  const currentOutcome = outcomes.find((o) => o.id === activeOutcomeId);

  const emitSelection = (
    subjectSlug: SubjectSlug,
    unitId: string,
    topicId: string,
    outcomeId: string
  ) => {
    onSelectionChange?.({
      subjectSlug,
      unitId,
      topicId,
      outcomeId,
    });
  };

  const handleSubjectChange = (nextSlug: SubjectSlug) => {
    setSelectedSubject(nextSlug);
    const nextUnits = getUnitsBySubject(subjects, nextSlug);
    const nextUnitId = nextUnits[0]?.id ?? '';
    const nextTopics = getTopicsByUnit(subjects, nextSlug, nextUnitId);
    const nextTopicId = nextTopics[0]?.id ?? '';
    const nextOutcomes = getOutcomesByTopic(
      subjects,
      nextSlug,
      nextUnitId,
      nextTopicId
    );
    const nextOutcomeId = nextOutcomes[0]?.id ?? '';

    setSelectedUnitId(nextUnitId);
    setSelectedTopicId(nextTopicId);
    setSelectedOutcomeId(nextOutcomeId);
    emitSelection(nextSlug, nextUnitId, nextTopicId, nextOutcomeId);
  };

  const handleUnitChange = (nextUnitId: string) => {
    setSelectedUnitId(nextUnitId);
    const nextTopics = getTopicsByUnit(subjects, selectedSubject, nextUnitId);
    const nextTopicId = nextTopics[0]?.id ?? '';
    const nextOutcomes = getOutcomesByTopic(
      subjects,
      selectedSubject,
      nextUnitId,
      nextTopicId
    );
    const nextOutcomeId = nextOutcomes[0]?.id ?? '';

    setSelectedTopicId(nextTopicId);
    setSelectedOutcomeId(nextOutcomeId);
    emitSelection(selectedSubject, nextUnitId, nextTopicId, nextOutcomeId);
  };

  const handleTopicChange = (nextTopicId: string) => {
    setSelectedTopicId(nextTopicId);
    const nextOutcomes = getOutcomesByTopic(
      subjects,
      selectedSubject,
      activeUnitId,
      nextTopicId
    );
    const nextOutcomeId = nextOutcomes[0]?.id ?? '';

    setSelectedOutcomeId(nextOutcomeId);
    emitSelection(selectedSubject, activeUnitId, nextTopicId, nextOutcomeId);
  };

  const handleOutcomeChange = (nextOutcomeId: string) => {
    setSelectedOutcomeId(nextOutcomeId);
    emitSelection(selectedSubject, activeUnitId, activeTopicId, nextOutcomeId);
  };

  const handleCopySummary = async () => {
    if (!currentSubject || !currentUnit || !currentTopic) return;
    const summary = [
      `Ders: ${currentSubject.name}`,
      `${currentUnit.kind}: ${currentUnit.title}`,
      `Konu: ${currentTopic.title}`,
      currentOutcome
        ? `Kazanım: ${currentOutcome.code} - ${currentOutcome.text}`
        : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleReset = () => {
    handleSubjectChange(defaultSubject);
  };

  return (
    <div className="space-y-6">
      {/* Header strip with summary figures and optional management switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
          <span className="font-mono tabular-nums font-semibold text-[#0B1F3A]">
            {stats.subjects} Ders
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono tabular-nums">
            {stats.units} Ünite / Tema
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono tabular-nums">{stats.topics} Konu</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono tabular-nums">{stats.outcomes} Kazanım</span>
        </div>

        {allowManage && (
          <div
            role="tablist"
            aria-label="Müfredat görünümü"
            className="inline-flex p-1 rounded-lg bg-slate-200/70 self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'selector'}
              onClick={() => setActiveTab('selector')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'selector'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Konu Seçim Sistemi
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'manage'}
              onClick={() => setActiveTab('manage')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'manage'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Yeni Konu / Kazanım Ekle
            </button>
          </div>
        )}
      </div>

      {activeTab === 'manage' && allowManage ? (
        <CurriculumManagerForm
          subjects={subjects}
          defaultSubjectSlug={selectedSubject}
          onUpdated={refresh}
        />
      ) : (
        <div className="space-y-6">
          {/* Cascading dropdown strip */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="sel-subject"
                  className="block text-xs font-semibold text-slate-500 mb-1.5"
                >
                  1. Ders Seçimi
                </label>
                <div className="relative">
                  <select
                    id="sel-subject"
                    value={selectedSubject}
                    onChange={(e) =>
                      handleSubjectChange(e.target.value as SubjectSlug)
                    }
                    className="w-full appearance-none min-h-[46px] pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  >
                    {subjects.map((subject) => (
                      <option key={subject.slug} value={subject.slug}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="sel-unit"
                  className="block text-xs font-semibold text-slate-500 mb-1.5"
                >
                  2. Ünite / Tema Seçimi ({units.length})
                </label>
                <div className="relative">
                  <select
                    id="sel-unit"
                    value={activeUnitId}
                    onChange={(e) => handleUnitChange(e.target.value)}
                    className="w-full appearance-none min-h-[46px] pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  >
                    {units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.order}. {unit.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="sel-topic"
                  className="block text-xs font-semibold text-slate-500 mb-1.5"
                >
                  3. Konu Seçimi ({topics.length})
                </label>
                <div className="relative">
                  <select
                    id="sel-topic"
                    value={activeTopicId}
                    onChange={(e) => handleTopicChange(e.target.value)}
                    className="w-full appearance-none min-h-[46px] pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  >
                    {topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Hierarchy path breadcrumb */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-600 min-w-0">
                <span className="font-semibold text-[#0B1F3A]">
                  {currentSubject?.name}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>{currentUnit?.title}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="font-medium text-[#1D4ED8]">
                  {currentTopic?.title}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sıfırla</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0B1F3A] border border-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Seçimi Kopyala</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 3-column visual explorer: Units -> Topics -> Outcomes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Column 1: Units / Themes */}
            <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                  {currentSubject?.unitLabel === 'Tema'
                    ? 'Temalar'
                    : 'Üniteler'}
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {units.length}
                </span>
              </div>
              <ul className="divide-y divide-slate-100 flex-1 max-h-[420px] overflow-y-auto">
                {units.map((unit) => {
                  const selected = unit.id === activeUnitId;
                  return (
                    <li key={unit.id}>
                      <button
                        type="button"
                        onClick={() => handleUnitChange(unit.id)}
                        className={`w-full text-left px-5 py-3.5 flex items-start justify-between gap-3 transition-colors ${
                          selected
                            ? 'bg-[#EFF4FF] text-[#0B1F3A]'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums block ${
                              selected ? 'text-[#1D4ED8]' : 'text-slate-400'
                            }`}
                          >
                            {String(unit.order).padStart(2, '0')}. {unit.kind}
                          </span>
                          <span className="mt-0.5 block text-sm font-semibold leading-snug">
                            {unit.title}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-slate-400 tabular-nums pt-0.5 shrink-0">
                          {unit.topics.length} konu
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Column 2: Topics */}
            <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                  Konular
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {topics.length}
                </span>
              </div>
              <ul className="divide-y divide-slate-100 flex-1 max-h-[420px] overflow-y-auto">
                {topics.map((topic) => {
                  const selected = topic.id === activeTopicId;
                  return (
                    <li key={topic.id}>
                      <button
                        type="button"
                        onClick={() => handleTopicChange(topic.id)}
                        className={`w-full text-left px-5 py-3.5 transition-colors ${
                          selected
                            ? 'bg-[#EFF4FF] text-[#0B1F3A]'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              selected
                                ? 'text-[#1D4ED8] font-semibold'
                                : 'text-slate-400'
                            }`}
                          >
                            {topic.order}. Konu
                          </span>
                          {topic.source === 'custom' && (
                            <span className="text-[11px] font-medium text-[#1D4ED8]">
                              Özel Ekleme
                            </span>
                          )}
                        </div>
                        <span className="mt-1 block text-sm font-semibold leading-snug">
                          {topic.title}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500 leading-relaxed">
                          {topic.description}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Column 3: Learning Outcomes (Kazanımlar) */}
            <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                  Kazanımlar
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {outcomes.length}
                </span>
              </div>

              {outcomes.length === 0 ? (
                <div className="p-6 text-sm text-slate-500 flex-1">
                  Bu konu için henüz kazanım tanımlanmamış.{' '}
                  {allowManage &&
                    'Yeni Konu / Kazanım Ekle sekmesinden kazanım ekleyebilirsiniz.'}
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 flex-1 max-h-[420px] overflow-y-auto">
                  {outcomes.map((outcome) => {
                    const selected = outcome.id === activeOutcomeId;
                    return (
                      <li key={outcome.id}>
                        <button
                          type="button"
                          onClick={() => handleOutcomeChange(outcome.id)}
                          className={`w-full text-left px-5 py-4 transition-colors ${
                            selected
                              ? 'bg-[#EFF4FF] text-[#0B1F3A]'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums ${
                                selected ? 'text-[#1D4ED8]' : 'text-[#0B1F3A]'
                              }`}
                            >
                              {outcome.code}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {outcome.source === 'custom'
                                ? 'Öğretmen'
                                : 'Müfredat'}
                            </span>
                          </div>
                          <span className="mt-1.5 block text-sm leading-relaxed">
                            {outcome.text}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {currentOutcome && (
                <div className="px-5 py-3.5 bg-[#F8FAFD] border-t border-slate-100 text-xs text-slate-600">
                  Soru ekleme ekranı için seçili kazanım:{' '}
                  <span className="font-mono font-semibold text-[#0B1F3A]">
                    {currentOutcome.code}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
