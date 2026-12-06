'use client';

import Link from 'next/link';
import { Play } from 'lucide-react';
import type { MovieWithEpisodeCount } from '@/types/database';
import type { WatchHistoryEntry } from '@/lib/watch-history';
import { formatCount } from '@/lib/video';
import { MediaImage } from './MediaImage';

interface MovieCardProps {
  movie: MovieWithEpisodeCount;
  historyEntry?: WatchHistoryEntry | null;
}

export function MovieCard({ movie, historyEntry }: MovieCardProps) {
  const targetHref = historyEntry
    ? `/watch/${movie.slug}?ep=${historyEntry.episodeNumber}`
    : `/watch/${movie.slug}`;

  const statusText = movie.status === 'completed' ? 'Hoàn thành' : 'Đang ra';
  const statusColor =
    movie.status === 'completed' ? 'text-emerald-300' : 'text-cyan-300';

  return (
    <article className="group flex flex-col">
      <Link
        href={targetHref}
        className="relative block aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0f172a] transition-[transform,border-color,box-shadow] duration-200 ease-out group-hover:-translate-y-1 group-hover:border-cyan-400/45 group-hover:shadow-[0_14px_34px_-12px_rgba(6,182,212,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <MediaImage
          src={movie.poster_url || movie.banner_url}
          alt={movie.title}
          fallbackTitle={movie.title}
          variant="poster"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />

        {/* Lớp phủ tối phía dưới giúp đọc nhanh định dạng và tập đang xem */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090d16]/90 via-[#090d16]/35 to-transparent"
        />

        {/* Nút Play hiện khi hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400 text-[#090d16] shadow-[0_0_24px_rgba(34,211,238,0.6)]">
            <Play className="h-5 w-5 translate-x-0.5 fill-current" />
          </span>
        </div>

        {/* Thông tin góc dưới poster bằng typography gọn sạch */}
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 text-xs font-medium text-slate-200 tabular-nums">
          <span>{movie.aspect_ratio}</span>
          <span>
            {movie.episode_count > 0 ? `${movie.episode_count} tập` : 'Sắp chiếu'}
          </span>
        </div>
      </Link>

      <div className="mt-3 flex flex-col gap-1 px-0.5">
        <Link
          href={targetHref}
          className="line-clamp-2 text-[15px] font-semibold leading-snug text-slate-100 transition-colors group-hover:text-cyan-300"
        >
          {movie.title}
        </Link>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-slate-400 tabular-nums">
          <span className={statusColor}>{statusText}</span>
          <span aria-hidden="true">·</span>
          <span>{movie.genre}</span>
          {movie.views > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatCount(movie.views)} xem</span>
            </>
          )}
        </div>

        {historyEntry && (
          <Link
            href={targetHref}
            className="mt-0.5 text-[13px] font-medium text-cyan-300/90 hover:text-cyan-200 tabular-nums"
          >
            Xem tiếp Tập {historyEntry.episodeNumber}
          </Link>
        )}
      </div>
    </article>
  );
}
