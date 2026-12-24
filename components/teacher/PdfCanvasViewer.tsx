'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Crop,
  Loader2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

interface DraftOption {
  id: string;
  label: string;
}

interface PdfCanvasViewerProps {
  file: File;
  draftOptions: DraftOption[];
  onAttachImageToDraft: (draftId: string, file: File) => void;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CroppedCapture {
  file: File;
  previewUrl: string;
  copiedToClipboard: boolean;
}

export default function PdfCanvasViewer({
  file,
  draftOptions,
  onAttachImageToDraft,
}: PdfCanvasViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [docKey, setDocKey] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1.25);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [renderingPage, setRenderingPage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Şekil kırpma state'i
  const [cropMode, setCropMode] = useState(false);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [capture, setCapture] = useState<CroppedCapture | null>(null);
  const [selectedDraftId, setSelectedDraftId] = useState('');
  const [attachMessage, setAttachMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  // PDF dosyasını istemci tarafında yükle (iframe olmadan doğrudan canvas'a çizmek için)
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const buffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        const pdf = await loadingTask.promise;

        if (cancelled) {
          void pdf.destroy();
          return;
        }

        if (pdfDocRef.current) {
          void pdfDocRef.current.destroy();
        }
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setPageNumber(1);
        setPageInput('1');
        setError(null);
        setDocKey((k) => k + 1);
      } catch {
        if (!cancelled) {
          setError('PDF önizlemesi açılamadı. Dosyanın şifresiz ve geçerli bir PDF olduğundan emin olun.');
          setNumPages(0);
        }
      } finally {
        if (!cancelled) {
          setLoadingDoc(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (pdfDocRef.current) {
        void pdfDocRef.current.destroy();
        pdfDocRef.current = null;
      }
    };
  }, [file]);

  // Seçili sayfayı yüksek çözünürlükle canvas'a çiz
  useEffect(() => {
    const pdf = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!pdf || !canvas || numPages === 0 || pageNumber < 1 || pageNumber > numPages) return;

    let cancelled = false;

    const draw = async () => {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, viewport.width, viewport.height);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
        if (!cancelled) {
          setError(null);
        }
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name !== 'RenderingCancelledException' && !cancelled) {
          setError('Bu PDF sayfası çizilirken bir sorun oluştu.');
        }
      } finally {
        if (!cancelled) {
          renderTaskRef.current = null;
          setRenderingPage(false);
        }
      }
    };

    void draw();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
  }, [docKey, numPages, pageNumber, scale]);

  const goToPage = (nextPage: number) => {
    if (numPages === 0) return;
    const clamped = Math.max(1, Math.min(numPages, nextPage));
    if (clamped === pageNumber) return;
    setRenderingPage(true);
    setCropRect(null);
    setPageNumber(clamped);
    setPageInput(String(clamped));
  };

  const changeZoom = (delta: number) => {
    const next = Math.max(0.75, Math.min(2.25, Math.round((scale + delta) * 100) / 100));
    if (next === scale) return;
    setRenderingPage(true);
    setCropRect(null);
    setScale(next);
  };

  const getRelativePoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropMode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getRelativePoint(e);
    dragStartRef.current = pt;
    setCropRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
    setAttachMessage(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropMode || !dragStartRef.current) return;
    const pt = getRelativePoint(e);
    const start = dragStartRef.current;
    setCropRect({
      x: Math.min(start.x, pt.x),
      y: Math.min(start.y, pt.y),
      w: Math.abs(pt.x - start.x),
      h: Math.abs(pt.y - start.y),
    });
  };

  const handlePointerUp = () => {
    if (!cropMode || !dragStartRef.current || !cropRect) {
      dragStartRef.current = null;
      return;
    }
    dragStartRef.current = null;

    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    if (!canvas || !overlay || cropRect.w < 16 || cropRect.h < 16) {
      setCropRect(null);
      return;
    }

    const displayRect = overlay.getBoundingClientRect();
    const ratioX = canvas.width / Math.max(1, displayRect.width);
    const ratioY = canvas.height / Math.max(1, displayRect.height);

    const sx = Math.floor(cropRect.x * ratioX);
    const sy = Math.floor(cropRect.y * ratioY);
    const sw = Math.max(1, Math.floor(cropRect.w * ratioX));
    const sh = Math.max(1, Math.floor(cropRect.h * ratioY));

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = sw;
    tempCanvas.height = sh;
    const tCtx = tempCanvas.getContext('2d');
    if (!tCtx) {
      setCropRect(null);
      return;
    }
    tCtx.fillStyle = '#FFFFFF';
    tCtx.fillRect(0, 0, sw, sh);
    tCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);

    tempCanvas.toBlob(async (blob) => {
      if (!blob) {
        setCropRect(null);
        return;
      }

      const fileObj = new File([blob], `pdf-sayfa-${pageNumber}-sekil-${Date.now()}.png`, {
        type: 'image/png',
      });

      let copied = false;
      try {
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          copied = true;
        }
      } catch {
        copied = false;
      }

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(blob);
      previewUrlRef.current = nextUrl;

      setCapture({ file: fileObj, previewUrl: nextUrl, copiedToClipboard: copied });
      setCropRect(null);
      if (!selectedDraftId && draftOptions.length > 0) {
        setSelectedDraftId(draftOptions[0].id);
      }
    }, 'image/png');
  };

  const handleAttach = () => {
    const targetId = selectedDraftId || draftOptions[0]?.id;
    if (!capture || !targetId) return;
    onAttachImageToDraft(targetId, capture.file);
    const targetLabel = draftOptions.find((d) => d.id === targetId)?.label ?? 'Seçili soru';
    setAttachMessage(`Görsel "${targetLabel}" kartına eklendi.`);
    setCropMode(false);
  };

  const clearCapture = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setCapture(null);
    setAttachMessage(null);
  };

  return (
    <div className="space-y-3">
      {/* Araç Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageNumber <= 1 || loadingDoc}
            onClick={() => goToPage(pageNumber - 1)}
            aria-label="Önceki sayfa"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] hover:border-[#1D4ED8] disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number.parseInt(pageInput, 10);
              if (Number.isFinite(parsed)) goToPage(parsed);
            }}
            className="flex items-center gap-1.5 text-xs font-medium text-[#0B1F3A]"
          >
            <span>Sayfa</span>
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={() => {
                const parsed = Number.parseInt(pageInput, 10);
                if (Number.isFinite(parsed)) goToPage(parsed);
                else setPageInput(String(pageNumber));
              }}
              aria-label="Sayfa numarası"
              className="w-11 h-8 px-1.5 text-center rounded-lg border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:border-[#1D4ED8]"
            />
            <span className="text-slate-500">/ {numPages || '—'}</span>
          </form>
          <button
            type="button"
            disabled={numPages === 0 || pageNumber >= numPages || loadingDoc}
            onClick={() => goToPage(pageNumber + 1)}
            aria-label="Sonraki sayfa"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] hover:border-[#1D4ED8] disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={scale <= 0.75 || loadingDoc}
            onClick={() => changeZoom(-0.25)}
            aria-label="Küçült"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] hover:border-[#1D4ED8] disabled:opacity-40"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="text-xs font-semibold text-slate-600 min-w-[44px] text-center">
            %{Math.round(scale * 100)}
          </span>
          <button
            type="button"
            disabled={scale >= 2.25 || loadingDoc}
            onClick={() => changeZoom(0.25)}
            aria-label="Büyüt"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] hover:border-[#1D4ED8] disabled:opacity-40"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={loadingDoc || numPages === 0}
            onClick={() => {
              setCropMode((v) => !v);
              setCropRect(null);
            }}
            className={`ml-1 inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
              cropMode
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                : 'bg-white text-[#0B1F3A] border-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
            }`}
          >
            <Crop className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{cropMode ? 'Kırpma Açık (Sürükle)' : 'Şekil Kırp'}</span>
          </button>
        </div>
      </div>

      {cropMode && (
        <p className="text-xs text-[#1D4ED8] font-medium bg-[#EFF4FF] border border-[#BFDBFE] rounded-lg px-3 py-2">
          Aşağıdaki sayfa üzerinde fareyle veya parmağınızla bir dikdörtgen sürükleyerek şekli kırpın; ardından istediğiniz soru kartına doğrudan ekleyin veya Ctrl+V ile yapıştırın.
        </p>
      )}

      {attachMessage && (
        <div role="status" className="text-xs text-emerald-900 font-medium bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
          <span>{attachMessage}</span>
        </div>
      )}

      {/* Kırpılan Şekil Önizleme ve Hızlı Ekleme */}
      {capture && (
        <div className="p-3 rounded-xl bg-white border border-[#BFDBFE] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-20 h-16 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={capture.previewUrl}
                alt="Kırpılan şekil önizlemesi"
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="text-xs space-y-0.5 min-w-0">
              <p className="font-semibold text-[#0B1F3A]">Şekil kırpıldı</p>
              <p className="text-slate-500">
                {capture.copiedToClipboard
                  ? 'Panoya da kopyalandı (Ctrl+V ile de yapıştırabilirsiniz).'
                  : 'Aşağıdaki listeden bir soruya doğrudan ekleyebilirsiniz.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {draftOptions.length > 0 && (
              <>
                <select
                  value={selectedDraftId || draftOptions[0]?.id || ''}
                  onChange={(e) => setSelectedDraftId(e.target.value)}
                  aria-label="Görselin ekleneceği soru"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] max-w-[200px]"
                >
                  {draftOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAttach}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8]"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Soruya Ekle</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={clearCapture}
              aria-label="Kırpılan görseli kapat"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Canvas Görüntüleyici Alanı */}
      <div className="rounded-xl border border-slate-300 bg-slate-200/80 overflow-auto max-h-[520px] p-4 flex justify-center">
        {error ? (
          <div className="py-12 px-6 text-center text-sm text-red-700 bg-white rounded-xl border border-red-200 max-w-md my-auto">
            {error}
          </div>
        ) : loadingDoc ? (
          <div className="py-16 flex items-center gap-2 text-sm text-[#0B1F3A]">
            <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>PDF sayfası hazırlanıyor...</span>
          </div>
        ) : (
          <div className="relative inline-block shadow-md bg-white">
            <canvas ref={canvasRef} className="block max-w-none" />
            <div
              ref={overlayRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className={`absolute inset-0 ${cropMode ? 'cursor-crosshair touch-none' : 'pointer-events-none'}`}
            >
              {cropRect && (
                <div
                  className="absolute border-2 border-[#1D4ED8] bg-[#1D4ED8]/15"
                  style={{
                    left: `${cropRect.x}px`,
                    top: `${cropRect.y}px`,
                    width: `${cropRect.w}px`,
                    height: `${cropRect.h}px`,
                  }}
                />
              )}
            </div>
            {renderingPage && (
              <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
