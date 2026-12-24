'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useCurriculum } from '@/hooks/use-curriculum';
import { SubjectSlug } from '@/lib/types';

interface SubjectUnitsAccordionProps {
  subjectSlug: SubjectSlug;
}

export default function SubjectUnitsAccordion({
  subjectSlug,
}: SubjectUnitsAccordionProps) {
  const { subjects } = useCurriculum();
  const subject = subjects.find((s) => s.slug === subjectSlug);
  const [openUnitId, setOpenUnitId] = useState<string>(
    subject?.units[0]?.id ?? ''
  );

  if (!subject) return null;

  return (
    <div className="space-y-3">
      {subject.units.map((unit) => {
        const isOpen = openUnitId === unit.id;
        return (
          <div
            key={unit.id}
            className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenUnitId(isOpen ? '' : unit.id)}
              aria-expanded={isOpen}
              className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-baseline gap-3 min-w-0">
                <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                  {String(unit.order).padStart(2, '0')}. {unit.kind}
                </span>
                <span className="font-display text-base sm:text-lg font-bold text-[#0B1F3A] truncate">
                  {unit.title}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline font-mono text-xs text-slate-500 tabular-nums">
                  {unit.topics.length} Konu
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#1D4ED8]' : ''
                  }`}
                  aria-hidden="true"
                />
              </div>
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 divide-y divide-slate-100">
                {unit.topics.map((topic) => (
                  <div key={topic.id} className="px-6 py-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-[15px] font-bold text-[#0B1F3A]">
                        {topic.order}. {topic.title}
                      </h3>
                      {topic.source === 'custom' && (
                        <span className="text-xs font-medium text-[#1D4ED8]">
                          Öğretmen Eklemesi
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {topic.description}
                    </p>

                    {(topic.outcomes?.length ?? 0) > 0 && (
                      <ul className="mt-3.5 space-y-2 pt-3 border-t border-slate-100/90">
                        {topic.outcomes?.map((outcome) => (
                          <li
                            key={outcome.id}
                            className="flex items-baseline gap-2.5 text-sm text-slate-700"
                          >
                            <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                              {outcome.code}
                            </span>
                            <span className="leading-relaxed">
                              {outcome.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
