'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Film, Play, Search, ShieldCheck, X } from 'lucide-react';
import {
  MOVIE_GENRES,
  type AspectRatio,
  type MovieWithEpisodeCount,
} from '@/types/database';
import { normalizeVietnameseText } from '@/lib/slug';
import { formatCount } from '@/lib/video';
import { useAllWatchHistory } from '@/lib/watch-history';
import { MediaImage } from './MediaImage';
import { MovieCard } from './MovieCard';
import { useMovieSearch } from './SearchProvider';

interface HomeClientProps {
  movies: MovieWithEpisodeCount[];
  configured: boolean;
}

export function HomeClient({ movies, configured }: HomeClientProps) {
  const { query, setQuery } = useMovieSearch();
  const [selectedGenre, setSelectedGenre] = useState<string>('Tất cả');
  const [selectedRatio, setSelectedRatio] = useState<'all' | AspectRatio>('all');
  const watchHistory = useAllWatchHistory();

  // Danh sách thể loại động kết hợp danh sách mặc định và các thể loại có trong DB
  const genreOptions = useMemo(() => {
    const set = new Set<string>(MOVIE_GENRES);
    movies.forEach((m) => {
      if (m.genre?.trim()) set.add(m.genre.trim());
    });
    return Array.from(set);
  }, [movies]);

  const heroMovie = useMemo(() => {
    if (movies.length === 0) return null;
    return movies.find((m) => m.is_featured) ?? movies[0];
  }, [movies]);

  const normalizedQuery = normalizeVietnameseText(query);

  const filteredMovies = useMemo(() => {
    return movies.filter((movie) => {
      if (selectedGenre !== 'Tất cả' && movie.genre !== selectedGenre) {
        return false;
      }
      if (selectedRatio !== 'all' && movie.aspect_ratio !== selectedRatio) {
        return false;
      }
      if (normalizedQuery) {
        const haystack = normalizeVietnameseText(
          `${movie.title} ${movie.genre} ${movie.description}`
        );
        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });
  }, [movies, selectedGenre, selectedRatio, normalizedQuery]);

  // Empty State khi database chưa có phim nào (KHÔNG hardcode phim giả)
  if (movies.length === 0) {
    return (
      <section className="relative flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-500/12 blur-[110px]" />
        </div>

        <div className="relative z-10 flex max-w-lg flex-col items-center rounded-3xl border border-white/[0.08] bg-[#0f172a]/70 p-8 text-center backdrop-blur-xl sm:p-12">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300 shadow-[0_0_32px_rgba(6,182,212,0.22)]">
            <Film className="h-8 w-8" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Chưa có bộ phim nào được đăng tải
          </h1>

          <p className="mt-3 max-w-md text-base leading-relaxed text-slate-300">
            Kho phim Fish AI phim hiện đang trống. Hãy đăng nhập trang quản trị để
            đăng tải bộ phim và tập phim đầu tiên của bạn.
          </p>

          {!configured && (
            <p className="mt-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-200">
              Hệ thống chưa kết nối Supabase. Xem hướng dẫn trong{' '}
              <code className="font-semibold text-amber-100">HUONG_DAN_DEPLOY.md</code>{' '}
              để cấu hình cơ sở dữ liệu miễn phí.
            </p>
          )}

          <Link
            href="/admin"
            className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 px-6 text-sm font-semibold text-[#090d16] shadow-[0_8px_28px_-6px_rgba(6,182,212,0.65)] transition-[transform,filter] duration-150 hover:brightness-110 active:scale-[0.98]"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Thêm bộ phim đầu tiên</span>
          </Link>
        </div>
      </section>
    );
  }

  const isSearching = normalizedQuery.length > 0;

  return (
    <div className="flex flex-1 flex-col">
      {/* Hero Banner nổi bật tràn sát mép trên khi chưa nhập từ khóa tìm kiếm */}
      {heroMovie && !isSearching && (
        <section className="relative -mt-16 min-h-[72vh] w-full overflow-hidden pt-16 sm:min-h-[78vh]">
          <MediaImage
            src={heroMovie.banner_url || heroMovie.poster_url}
            alt={heroMovie.title}
            variant="banner"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Lớp phủ gradient đa chiều đảm bảo tương phản WCAG AA cho chữ */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090d16] via-[#090d16]/75 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/30 to-[#090d16]/45"
          />

          <div className="relative z-10 mx-auto flex min-h-[calc(72vh-4rem)] max-w-7xl flex-col justify-end px-4 pb-12 pt-20 sm:min-h-[calc(78vh-4rem)] sm:px-6 sm:pb-16 lg:px-8">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-50 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                {heroMovie.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-slate-200 tabular-nums">
                <span className="text-cyan-300">
                  {heroMovie.status === 'completed' ? 'Hoàn thành' : 'Đang ra'}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>{heroMovie.genre}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>
                  {heroMovie.episode_count > 0
                    ? `${heroMovie.episode_count} tập`
                    : 'Sắp chiếu'}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>Khung hình {heroMovie.aspect_ratio}</span>
                {heroMovie.views > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span>{formatCount(heroMovie.views)} lượt xem</span>
                  </>
                )}
              </div>

              {heroMovie.description && (
                <p className="mt-4 line-clamp-2 max-w-[60ch] text-base leading-relaxed text-slate-300">
                  {heroMovie.description}
                </p>
              )}

              <div className="mt-7">
                <Link
                  href={`/watch/${heroMovie.slug}`}
                  className="inline-flex h-12 items-center gap-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 px-7 text-base font-bold text-[#090d16] shadow-[0_12px_36px_-8px_rgba(6,182,212,0.7)] transition-[transform,filter] duration-150 hover:brightness-110 active:scale-[0.98]"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Xem ngay</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Khu vực Bộ lọc thể loại & Danh sách phim */}
      <section className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Thanh tìm kiếm nhanh trên mobile để lọc tức thì */}
        <div className="mb-5 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nhanh phim AI..."
              aria-label="Tìm nhanh phim AI"
              className="h-10 w-full rounded-full border border-white/10 bg-[#0f172a] pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-400/70 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Lọc theo thể loại"
            className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0"
          >
            {genreOptions.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedGenre(genre)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-[background-color,color] duration-150 ${
                    active
                      ? 'bg-cyan-400 text-[#090d16] font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-slate-100'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 shrink-0">
            <label htmlFor="ratio-filter" className="text-sm text-slate-400">
              Khung hình:
            </label>
            <select
              id="ratio-filter"
              value={selectedRatio}
              onChange={(e) =>
                setSelectedRatio(e.target.value as 'all' | AspectRatio)
              }
              className="h-9 rounded-full border border-white/10 bg-[#0f172a] px-3.5 text-sm text-slate-200 focus:border-cyan-400/70 focus:outline-none"
            >
              <option value="all">Tất cả</option>
              <option value="16:9">Ngang 16:9</option>
              <option value="9:16">Dọc 9:16</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex items-baseline justify-between gap-4">
          <h2 className="text-[22px] font-bold tracking-tight text-slate-50">
            {isSearching
              ? `Kết quả cho "${query.trim()}"`
              : selectedGenre === 'Tất cả'
                ? 'Kho phim AI mới cập nhật'
                : `Phim thể loại ${selectedGenre}`}
          </h2>
          <span className="text-sm text-slate-400 tabular-nums">
            {filteredMovies.length} bộ phim
          </span>
        </div>

        {filteredMovies.length === 0 ? (
          <div className="mt-10 flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#0f172a]/50 px-6 py-14 text-center">
            <p className="text-base font-medium text-slate-200">
              Không tìm thấy bộ phim nào khớp với bộ lọc hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedGenre('Tất cả');
                setSelectedRatio('all');
              }}
              className="mt-4 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-5 py-2 text-sm font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
            {filteredMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                historyEntry={watchHistory[movie.slug] ?? null}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
