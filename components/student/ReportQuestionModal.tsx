'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  ImagePlus,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import {
  createQuestionReport,
  REPORT_REASON_LABELS,
  type FirestoreQuestion,
  type QuestionReportReasonKey,
} from '@/lib/firebase/firestore-service';
import { uploadReportImageToFirestore } from '@/lib/firebase/question-image-store';
import { LIMITS } from '@/lib/firebase/schema-constants';
import type { User } from 'firebase/auth';

interface ReportQuestionModalProps {
  user: User;
  question: FirestoreQuestion | null;
  onClose: () => void;
  onSubmitted?: (reportId: string, questionId: string) => void;
}

const REASON_KEYS: QuestionReportReasonKey[] = [
  'typo',
  'wrong_answer',
  'multiple_correct',
  'broken_image',
  'unclear',
  'other',
];

export default function ReportQuestionModal({
  user,
  question,
  onClose,
  onSubmitted,
}: ReportQuestionModalProps) {
  const [reason, setReason] = useState<QuestionReportReasonKey>('wrong_answer');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!question) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [question, submitting, onClose]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  if (!question) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Yalnızca PNG, JPEG veya WEBP formatında görsel ekleyebilirsiniz.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Görsel boyutu en fazla 10 MB olabilir.');
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || success) return;
    setError(null);

    const trimmedDesc = description.trim();
    if (reason === 'other' && trimmedDesc.length < 5) {
      setError('“Diğer” seçeneğinde lütfen en az 5 karakter açıklama yazın.');
      return;
    }

    setSubmitting(true);
    try {
      let uploadedUrl: string | undefined;
      let uploadedPath: string | undefined;

      if (imageFile) {
        const uploaded = await uploadReportImageToFirestore(user.uid, imageFile);
        uploadedUrl = uploaded.imageUrl;
        uploadedPath = uploaded.imagePath;
      }

      const reportId = await createQuestionReport(user, {
        question,
        reason,
        description: trimmedDesc || REPORT_REASON_LABELS[reason],
        imageUrl: uploadedUrl,
        imagePath: uploadedPath,
      });

      setSuccess(true);
      onSubmitted?.(reportId, question.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Bildirim gönderilirken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-question-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1F3A]/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#F8FAFD]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" aria-hidden={true} />
            </span>
            <div className="min-w-0">
              <h2
                id="report-question-modal-title"
                className="font-display text-base font-bold text-[#0B1F3A] truncate"
              >
                Yanlış Soru Bildir
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Bildiriminiz öğretmen ve yönetici paneline iletilecektir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Kapat"
            className="w-9 h-9 rounded-lg border border-slate-200 text-slate-500 hover:text-[#0B1F3A] hover:bg-white flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden={true} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {success ? (
            <div className="py-6 text-center space-y-4">
              <span className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" aria-hidden={true} />
              </span>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                  Bildiriminiz Alındı
                </h3>
                <p className="text-sm text-slate-600 max-w-sm mx-auto">
                  Teşekkür ederiz. Bildirdiğiniz soru öğretmen veya yönetici tarafından incelenecek ve gerekirse güncellenecektir.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-6 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors"
              >
                Tamam
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-xs text-slate-600 leading-relaxed line-clamp-3">
                <span className="font-semibold text-[#0B1F3A] mr-1.5">Soru:</span>
                {question.prompt}
              </div>

              <fieldset className="space-y-2">
                <legend className="text-xs font-bold uppercase tracking-wide text-[#0B1F3A] mb-2">
                  Bildirim Nedeni
                </legend>
                <div className="grid grid-cols-1 gap-2">
                  {REASON_KEYS.map((key) => {
                    const selected = reason === key;
                    return (
                      <label
                        key={key}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#1D4ED8] bg-[#EFF4FF] text-[#0B1F3A] font-medium'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="report-reason"
                          value={key}
                          checked={selected}
                          onChange={() => setReason(key)}
                          className="accent-[#1D4ED8]"
                        />
                        <span>{REPORT_REASON_LABELS[key]}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-1.5">
                <label
                  htmlFor="report-description"
                  className="text-xs font-bold uppercase tracking-wide text-[#0B1F3A]"
                >
                  Açıklama {reason === 'other' ? '(Zorunlu)' : '(İsteğe bağlı)'}
                </label>
                <textarea
                  id="report-description"
                  rows={3}
                  maxLength={LIMITS.REPORT_DESC_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Gördüğünüz hatayı kısaca açıklayabilirsiniz..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
                <p className="text-[11px] text-slate-400 text-right">
                  {description.length}/{LIMITS.REPORT_DESC_MAX}
                </p>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wide text-[#0B1F3A]">
                  Görsel Ekle (İsteğe bağlı)
                </span>
                {imagePreviewUrl ? (
                  <div className="relative rounded-xl border border-slate-200 bg-[#F8FAFD] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreviewUrl}
                      alt="Bildirim görseli önizleme"
                      className="max-h-44 mx-auto rounded-lg object-contain"
                    />
                    <button
                      type="button"
                      onClick={clearImage}
                      aria-label="Görseli kaldır"
                      className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                      <span>Kaldır</span>
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-1.5 px-4 py-5 rounded-xl border-2 border-dashed border-slate-300 bg-[#F8FAFD] hover:border-[#1D4ED8] hover:bg-[#EFF4FF]/40 cursor-pointer transition-colors text-center">
                    <ImagePlus className="w-5 h-5 text-[#1D4ED8]" aria-hidden={true} />
                    <span className="text-xs font-semibold text-[#0B1F3A]">
                      Ekran görüntüsü veya fotoğraf seçin
                    </span>
                    <span className="text-[11px] text-slate-500">
                      PNG, JPEG veya WEBP (otomatik sıkıştırılır)
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden={true} />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden={true} />
                  ) : (
                    <Flag className="w-4 h-4" aria-hidden={true} />
                  )}
                  <span>Bildirimi Gönder</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
