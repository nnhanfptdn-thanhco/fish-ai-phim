'use client';

import { useState } from 'react';
import { Film } from 'lucide-react';

interface MediaImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  variant?: 'poster' | 'banner';
}

export function MediaImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  variant = 'poster',
}: MediaImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = src?.trim() || '';
  const showFallback = !cleanSrc || failedSrc === cleanSrc;

  if (showFallback) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#0c1a2e] to-[#082032] text-slate-300 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-cyan-500/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-sky-500/10 blur-2xl"
        />
        <div className="relative z-10 flex flex-col items-center gap-2.5 px-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
            <Film className="h-5 w-5" />
          </div>
          {variant === 'poster' && fallbackTitle && (
            <span className="line-clamp-2 text-sm font-semibold text-slate-200">
              {fallbackTitle}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={cleanSrc}
      alt={alt}
      loading={variant === 'banner' ? 'eager' : 'lazy'}
      onError={() => setFailedSrc(cleanSrc)}
      className={className}
    />
  );
}
