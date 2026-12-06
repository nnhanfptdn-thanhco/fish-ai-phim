'use client';

import { useId } from 'react';

interface FishLogoProps {
  className?: string;
  compact?: boolean;
}

export function FishLogo({ className = '', compact = false }: FishLogoProps) {
  const gradId = useId();
  const tailGradId = useId();

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-9 w-9 shrink-0 drop-shadow-[0_0_12px_rgba(6,182,212,0.42)]"
      >
        <defs>
          <linearGradient id={gradId} x1="10" y1="10" x2="44" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <linearGradient id={tailGradId} x1="4" y1="14" x2="16" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>

        {/* Đuôi cá cách điệu */}
        <path
          d="M14.5 24L5.5 14.5C9.2 17.8 10.8 21 10.8 24C10.8 27 9.2 30.2 5.5 33.5L14.5 24Z"
          fill={`url(#${tailGradId})`}
        />

        {/* Vây lưng nhẹ */}
        <path
          d="M25 13.5C27.5 10 31.8 9.2 34.5 11.2C32 12.6 30.6 13.8 29.8 14.8L25 13.5Z"
          fill="#22d3ee"
          fillOpacity="0.85"
        />

        {/* Thân cá mềm mại */}
        <path
          d="M12.5 24C17.2 14.6 26.8 10.8 36.8 13.8C41.4 15.2 44.6 19.2 46 24C44.6 28.8 41.4 32.8 36.8 34.2C26.8 37.2 17.2 33.4 12.5 24Z"
          fill={`url(#${gradId})`}
        />

        {/* Tam giác nút Play bên trong thân cá */}
        <path
          d="M24.2 18.6L33.8 24L24.2 29.4V18.6Z"
          fill="#090d16"
        />

        {/* Mắt cá ánh sáng */}
        <circle cx="39.2" cy="20.4" r="1.45" fill="#f8fafc" />
      </svg>

      {!compact && (
        <span className="inline-flex items-baseline gap-1 text-[1.22rem] sm:text-[1.35rem] font-extrabold tracking-tight leading-none">
          <span className="text-slate-50">Fish</span>
          <span className="bg-gradient-to-r from-cyan-300 via-cyan-400 to-sky-400 bg-clip-text text-transparent">
            AI
          </span>
          <span className="font-semibold text-slate-300 text-[0.98em]">phim</span>
        </span>
      )}
    </span>
  );
}
