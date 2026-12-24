'use client';

import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Eye, Lock, Pencil, Trash2, User2, X, ZoomIn } from 'lucide-react';
import type { FirestoreQuestion } from '@/lib/firebase/firestore-service';
import type { Timestamp } from 'firebase/firestore';
import { QuestionImage } from '@/components/ui/QuestionImage';

interface QuestionViewModalProps {
  question: FirestoreQuestion | null;
  subjectName: string;
  unitName: string;
  topicName: string;
  canManage: boolean;
  readOnlyMessage?: string;
  onClose: () => void;
  onEdit: (question: FirestoreQuestion) => void;
  onRequestDelete: (question: FirestoreQuestion) => void;
}

const DIFFICULTY_META: Record<string, { label: string; className: string }> = {
  easy: { label: 'KOLAY', className: 'text-emerald-800 bg-emerald-50 border border-emerald-200/80' },
  medium: { label: 'ORTA', className: 'text-[#1D4ED8] bg-blue-50 border border-blue-200/80' },
  hard: { label: 'ZOR', className: 'text-amber-800 bg-amber-50 border border-amber-200/80' },
};

const TYPE_LABELS: Record<string, string> = {
  topic_based: 'Konu Bazlı',
  next_gen: 'Yeni Nesil LGS',
};

function formatDate(ts?: Timestamp | null): string | null {
  if (!ts || typeof ts.toDate !== 'function') return null;
  try {
    return ts.toDate().toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return null;
  }
}

export default function QuestionViewModal({
  question,
  subjectName,
  unitName,
  topicName,
  canManage,
  readOnlyMessage = 'Bu soru başka bir öğretmene aittir (yalnızca görüntüleme).',
  onClose,
  onEdit,
  onRequestDelete,
}: QuestionViewModalProps) {
  const [imageExpanded, setImageExpanded] = useState(false);

  useEffect(() => {
    if (!question) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (imageExpanded) {
          setImageExpanded(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [question, imageExpanded, onClose]);

  if (!question) return null;

  const diffMeta = DIFFICULTY_META[question.difficulty] ?? {
    label: question.difficulty.toUpperCase(),
    className: 'text-slate-700 bg-slate-100 border border-slate-200',
  };
  const createdLabel = formatDate(question.createdAt);
  const updatedLabel = formatDate(question.updatedAt);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-view-title"
      className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Üst Başlık */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0 bg-[#F8FAFD]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="question-view-title" className="font-display text-base font-bold text-[#0B1F3A] truncate">
                Soru Önizleme
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {subjectName}
                {unitName ? ` · ${unitName}` : ''} · {topicName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Önizlemeyi kapat"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#0B1F3A] hover:bg-slate-200/70 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Kaydırılabilir İçerik */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Etiket satırı */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`inline-block px-2.5 py-1 rounded font-bold tracking-wide text-[11px] ${diffMeta.className}`}>
              {diffMeta.label}
            </span>
            <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-medium">
              {TYPE_LABELS[question.questionType] ?? question.questionType}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 text-slate-600 font-medium">
              {question.visibility === 'private' ? (
                <>
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  <span>Yalnızca Bana Özel</span>
                </>
              ) : (
                <span>Soru Bankasında Görünür</span>
              )}
            </span>
          </div>

          {/* Kazanım */}
          {(question.outcomeCode || question.outcomeText) && (
            <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-xs leading-relaxed">
              <p className="font-semibold text-[#0B1F3A] mb-0.5">Kazanım</p>
              <p className="text-slate-600">
                {question.outcomeCode && (
                  <span className="font-mono font-semibold text-[#1D4ED8] mr-2">{question.outcomeCode}</span>
                )}
                {question.outcomeText || '—'}
              </p>
            </div>
          )}

          {/* Görsel */}
          {question.imageUrl && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setImageExpanded((prev) => !prev)}
                className="group relative w-full rounded-xl border border-slate-200 bg-[#F8FAFD] p-3 flex items-center justify-center hover:border-[#1D4ED8]/60 transition-colors"
                aria-label={imageExpanded ? 'Görseli küçült' : 'Görseli büyüt'}
              >
                <QuestionImage
                  src={question.imageUrl}
                  alt="Soru görseli"
                  className={`${imageExpanded ? 'max-h-[70vh]' : 'max-h-72'} w-auto object-contain rounded-lg transition-all`}
                />
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B1F3A]/85 text-white text-[11px] font-medium">
                  <ZoomIn className="w-3 h-3" aria-hidden="true" />
                  <span>{imageExpanded ? 'Küçült' : 'Büyüt'}</span>
                </span>
              </button>
            </div>
          )}

          {/* Soru Metni */}
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Soru Metni</p>
            <p className="text-[15px] text-[#0B1F3A] leading-relaxed whitespace-pre-wrap">{question.prompt}</p>
          </div>

          {/* Seçenekler */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                ['A', question.optionA],
                ['B', question.optionB],
                ['C', question.optionC],
                ['D', question.optionD],
              ] as const
            ).map(([key, text]) => {
              const isCorrect = question.correctOption === key;
              return (
                <div
                  key={key}
                  className={`px-4 py-3 rounded-xl border text-sm flex items-start gap-2.5 ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                      : 'bg-[#F8FAFD] border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="font-mono font-bold shrink-0">{key})</span>
                  <span className="flex-1 whitespace-pre-wrap">{text}</span>
                  {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />}
                </div>
              );
            })}
          </div>

          {/* Ayrıntılı Çözüm */}
          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200/90 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0B1F3A]">Ayrıntılı Çözüm</p>
              <span className="text-xs font-bold text-emerald-800">Doğru Cevap: {question.correctOption}</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {question.explanation || 'Bu soru için ayrıntılı çözüm girilmemiş.'}
            </p>
            {question.solutionImageUrl && (
              <div className="pt-2">
                <div className="rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center p-2">
                  <QuestionImage
                    src={question.solutionImageUrl}
                    alt="Çözüm şeması"
                    className="max-h-[300px] w-auto object-contain rounded"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Alt Bilgi */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <User2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ekleyen: {question.ownerName}</span>
            </span>
            {createdLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Eklenme: {createdLabel}</span>
              </span>
            )}
            {updatedLabel && updatedLabel !== createdLabel && (
              <span>Güncelleme: {updatedLabel}</span>
            )}
          </div>
        </div>

        {/* Alt Aksiyon Çubuğu */}
        <div className="px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          {canManage ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(question);
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#1D4ED8] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Düzenle</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestDelete(question);
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-red-700 border border-red-200 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sil</span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">{readOnlyMessage}</p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
