'use client';

import React, { useEffect, useState } from 'react';
import { ImageOff, Loader2 } from 'lucide-react';
import {
  getQuestionImageDataUrl,
  isAnyFirestoreImageUrl,
} from '@/lib/firebase/question-image-store';

interface QuestionImageProps {
  src: string;
  alt: string;
  className?: string;
  referrerPolicy?: React.ImgHTMLAttributes<HTMLImageElement>['referrerPolicy'];
}

interface ResolvedState {
  forSrc: string;
  dataUrl: string | null;
  failed: boolean;
}

export function QuestionImage({
  src,
  alt,
  className = '',
  referrerPolicy = 'no-referrer',
}: QuestionImageProps) {
  const isFs = isAnyFirestoreImageUrl(src);
  const [resolved, setResolved] = useState<ResolvedState | null>(null);
  const [directFailedSrc, setDirectFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!isFs) return;
    let active = true;

    void getQuestionImageDataUrl(src).then((dataUrl) => {
      if (!active) return;
      setResolved({
        forSrc: src,
        dataUrl,
        failed: !dataUrl,
      });
    });

    return () => {
      active = false;
    };
  }, [src, isFs]);

  const isCurrentResolved = isFs && resolved?.forSrc === src;
  const loading = isFs && !isCurrentResolved;
  const failed = isFs ? Boolean(isCurrentResolved && resolved?.failed) : directFailedSrc === src;
  const finalSrc = isFs ? (isCurrentResolved ? resolved?.dataUrl ?? null : null) : src;

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center gap-2 rounded-lg bg-slate-100/90 text-slate-500 min-h-[120px] min-w-[160px] px-4 py-6 text-xs ${className}`}
        aria-label="Görsel yükleniyor"
      >
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        <span>Görsel yükleniyor...</span>
      </div>
    );
  }

  if (failed || !finalSrc) {
    return (
      <div
        className="flex items-center justify-center gap-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 min-h-[96px] px-4 py-5 text-xs"
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Görsel görüntülenemedi.</span>
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={finalSrc}
      alt={alt}
      referrerPolicy={referrerPolicy}
      className={className}
      onError={() => {
        if (isFs) {
          setResolved({ forSrc: src, dataUrl: null, failed: true });
        } else {
          setDirectFailedSrc(src);
        }
      }}
    />
  );
}
