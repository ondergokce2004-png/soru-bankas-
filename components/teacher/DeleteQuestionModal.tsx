'use client';

import { useEffect } from 'react';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import type { FirestoreQuestion } from '@/lib/firebase/firestore-service';

interface DeleteQuestionModalProps {
  question: FirestoreQuestion | null;
  subjectName: string;
  topicName: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: (question: FirestoreQuestion) => void;
}

export default function DeleteQuestionModal({
  question,
  subjectName,
  topicName,
  deleting,
  onCancel,
  onConfirm,
}: DeleteQuestionModalProps) {
  useEffect(() => {
    if (!question || deleting) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [question, deleting, onCancel]);

  if (!question) return null;

  const snippet = question.prompt.length > 140 ? `${question.prompt.slice(0, 140)}…` : question.prompt;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-question-title"
      className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 border border-red-200/80 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="delete-question-title" className="font-display text-lg font-bold text-[#0B1F3A]">
                Soruyu Silmek İstiyor Musunuz?
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {subjectName} · {topicName}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            aria-label="Kapat"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 disabled:opacity-40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-sm text-slate-700 leading-relaxed">
          {snippet}
        </div>

        <div className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
          <p>
            Bu işlem soruyu <strong>Firebase Firestore</strong> veritabanından kalıcı olarak siler ve geri alınamaz.
          </p>
          {question.imagePath && (
            <p className="text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2">
              Bu soruya ekli görsel de artık kullanılmıyorsa <strong>veritabanından</strong> temizlenecektir.
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onConfirm(question)}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-60"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Trash2 className="w-4 h-4" aria-hidden="true" />}
            <span>{deleting ? 'Siliniyor...' : 'Evet, Kalıcı Olarak Sil'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
