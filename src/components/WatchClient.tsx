'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  Heart,
  ListVideo,
} from 'lucide-react';
import type { MovieDetail, MovieWithEpisodeCount } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { formatCount, parseVideoSource } from '@/lib/video';
import {
  useAutoplayPreference,
  useLikedMovies,
  useWatchHistory,
} from '@/lib/watch-history';
import { MovieCard } from './MovieCard';
import { SmartVideoPlayer } from './SmartVideoPlayer';

interface WatchClientProps {
  movie: MovieDetail;
  related: MovieWithEpisodeCount[];
  initialEpNumber: number | null;
}

export function WatchClient({
  movie,
  related,
  initialEpNumber,
}: WatchClientProps) {
  const router = useRouter();
  const { entry: historyEntry, saveProgress } = useWatchHistory(movie.slug);
  const [autoplay, setAutoplay] = useAutoplayPreference();
  const { isLiked, setLocalLiked } = useLikedMovies();

  const [selectedEpNumber, setSelectedEpNumber] = useState<number | null>(
    initialEpNumber
  );
  const [viewsDelta, setViewsDelta] = useState(0);
  const [likesCount, setLikesCount] = useState(movie.likes);
  const [likePending, setLikePending] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const viewedEpisodesRef = useRef<Set<string>>(new Set());

  const activeEpisode = useMemo(() => {
    if (movie.episodes.length === 0) return null;

    if (selectedEpNumber !== null) {
      const found = movie.episodes.find(
        (ep) => ep.episode_number === selectedEpNumber
      );
      if (found) return found;
    }

    if (historyEntry) {
      const fromHistory = movie.episodes.find(
        (ep) => ep.episode_number === historyEntry.episodeNumber
      );
      if (fromHistory) return fromHistory;
    }

    return movie.episodes[0];
  }, [movie.episodes, selectedEpNumber, historyEntry]);

  const activeIndex = useMemo(() => {
    if (!activeEpisode) return -1;
    return movie.episodes.findIndex((ep) => ep.id === activeEpisode.id);
  }, [movie.episodes, activeEpisode]);

  const prevEpisode = activeIndex > 0 ? movie.episodes[activeIndex - 1] : null;
  const nextEpisode =
    activeIndex >= 0 && activeIndex < movie.episodes.length - 1
      ? movie.episodes[activeIndex + 1]
      : null;

  const selectEpisode = useCallback(
    (episodeNumber: number) => {
      setCountdown(null);
      setSelectedEpNumber(episodeNumber);
      const target = movie.episodes.find(
        (ep) => ep.episode_number === episodeNumber
      );
      if (target) {
        saveProgress(target.id, target.episode_number, 0);
      }
      router.replace(`/watch/${movie.slug}?ep=${episodeNumber}`, {
        scroll: false,
      });
    },
    [movie.episodes, movie.slug, router, saveProgress]
  );

  // Tăng lượt xem khi mở một tập mới
  useEffect(() => {
    if (!activeEpisode) return;
    if (viewedEpisodesRef.current.has(activeEpisode.id)) return;
    viewedEpisodesRef.current.add(activeEpisode.id);

    const supabase = createClient();
    if (!supabase) return;

    void supabase
      .rpc('increment_movie_view', {
        p_movie_id: movie.id,
        p_episode_id: activeEpisode.id,
      })
      .then(({ error }) => {
        if (!error) {
          setViewsDelta((prev) => prev + 1);
        }
      });
  }, [activeEpisode, movie.id]);

  // Đếm ngược tự động chuyển tập khi phát xong
  useEffect(() => {
    if (countdown === null || !nextEpisode) return;
    if (countdown <= 0) {
      const timer = setTimeout(() => {
        selectEpisode(nextEpisode.episode_number);
      }, 0);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, nextEpisode, selectEpisode]);

  const liked = isLiked(movie.id);

  const handleToggleLike = async () => {
    if (likePending) return;
    const nextLiked = !liked;
    const delta = nextLiked ? 1 : -1;

    setLikePending(true);
    setLocalLiked(movie.id, nextLiked);
    setLikesCount((prev) => Math.max(0, prev + delta));

    const supabase = createClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('toggle_movie_like', {
        p_movie_id: movie.id,
        p_delta: delta,
      });
      if (!error && typeof data === 'number') {
        setLikesCount(data);
      }
    }
    setLikePending(false);
  };

  const resumeTime =
    activeEpisode &&
    historyEntry &&
    historyEntry.episodeId === activeEpisode.id
      ? historyEntry.currentTime
      : 0;

  const sourceInfo = activeEpisode
    ? parseVideoSource(activeEpisode.video_url)
    : null;

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Đường dẫn quay lại */}
      <div className="mb-4 flex items-center gap-2 text-sm text-slate-400">
        <Link href="/" className="transition-colors hover:text-cyan-300">
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <span className="line-clamp-1 text-slate-200">{movie.title}</span>
      </div>

      {/* Trình phát Video */}
      {activeEpisode ? (
        <div className="relative">
          <SmartVideoPlayer
            key={activeEpisode.id}
            videoUrl={activeEpisode.video_url}
            aspectRatio={movie.aspect_ratio}
            posterUrl={movie.banner_url || movie.poster_url}
            title={`${movie.title} - Tập ${activeEpisode.episode_number}`}
            initialTime={resumeTime}
            onProgress={(time) =>
              saveProgress(
                activeEpisode.id,
                activeEpisode.episode_number,
                time
              )
            }
            onEnded={() => {
              if (autoplay && nextEpisode) {
                setCountdown(3);
              }
            }}
          />

          {/* Thông báo tự động chuyển tập */}
          {countdown !== null && nextEpisode && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/35 bg-[#0f172a] px-4 py-3 text-sm">
              <span className="text-slate-200 tabular-nums">
                Đang chuyển sang <strong>Tập {nextEpisode.episode_number}</strong> sau{' '}
                {countdown} giây...
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCountdown(null)}
                  className="rounded-full border border-white/15 px-3.5 py-1 text-xs font-medium text-slate-300 hover:bg-white/10"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => selectEpisode(nextEpisode.episode_number)}
                  className="rounded-full bg-cyan-400 px-3.5 py-1 text-xs font-semibold text-[#090d16] hover:brightness-110"
                >
                  Phát ngay
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0f172a]/70 p-8 text-center">
          <Film className="mb-3 h-10 w-10 text-cyan-400" />
          <p className="text-base font-medium text-slate-200">
            Bộ phim này hiện chưa có tập phim nào.
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Quản trị viên có thể thêm tập mới tại trang quản trị.
          </p>
        </div>
      )}

      {/* Thanh điều khiển tập & Thao tác tương tác */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!prevEpisode}
            onClick={() =>
              prevEpisode && selectEpisode(prevEpisode.episode_number)
            }
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/12 bg-[#0f172a] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Tập trước</span>
          </button>

          <button
            type="button"
            disabled={!nextEpisode}
            onClick={() =>
              nextEpisode && selectEpisode(nextEpisode.episode_number)
            }
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/12 bg-[#0f172a] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Tập tiếp theo</span>
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={autoplay}
            onClick={() => setAutoplay(!autoplay)}
            className="inline-flex h-10 items-center gap-2.5 rounded-full border border-white/12 bg-[#0f172a] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-cyan-400/40"
          >
            <span>Tự động chuyển tập</span>
            <span
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                autoplay ? 'bg-cyan-400' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-[#090d16] transition-transform ${
                  autoplay ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleLike}
          disabled={likePending}
          aria-pressed={liked}
          className={`inline-flex h-10 items-center gap-2 rounded-full border px-5 text-sm font-semibold tabular-nums transition-[background-color,border-color,color] duration-150 ${
            liked
              ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
              : 'border-white/12 bg-[#0f172a] text-slate-200 hover:border-rose-400/40 hover:text-rose-200'
          }`}
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
          <span>{liked ? 'Đã thích' : 'Thả tim'}</span>
          <span className="text-slate-400">·</span>
          <span>{formatCount(likesCount)}</span>
        </button>
      </div>

      {/* Chi tiết phim & Danh sách chọn tập */}
      <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            {movie.title}
          </h1>

          {activeEpisode && (
            <p className="mt-1.5 text-base font-medium text-cyan-300 tabular-nums">
              Đang xem: Tập {activeEpisode.episode_number}
              {activeEpisode.title ? ` — ${activeEpisode.title}` : ''}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-400 tabular-nums">
            <span className="text-slate-200">{movie.genre}</span>
            <span aria-hidden="true">·</span>
            <span>
              {movie.status === 'completed' ? 'Hoàn thành' : 'Đang ra'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Khung hình {movie.aspect_ratio}</span>
            {sourceInfo && (
              <>
                <span aria-hidden="true">·</span>
                <span>Nguồn: {sourceInfo.label}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <Eye className="h-3.5 w-3.5 text-cyan-400" />
              {formatCount(movie.views + viewsDelta)} lượt xem
            </span>
          </div>

          {activeEpisode?.description && (
            <div className="mt-5 rounded-2xl border border-white/[0.07] bg-[#0f172a]/60 p-4">
              <h2 className="text-sm font-semibold text-slate-200">
                Nội dung tập {activeEpisode.episode_number}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                {activeEpisode.description}
              </p>
            </div>
          )}

          {movie.description && (
            <div className="mt-5">
              <h2 className="text-base font-semibold text-slate-100">
                Giới thiệu bộ phim
              </h2>
              <p className="mt-2 max-w-[65ch] whitespace-pre-line text-base leading-relaxed text-slate-300">
                {movie.description}
              </p>
            </div>
          )}
        </div>

        {/* Danh sách tập phim */}
        <aside className="lg:col-span-5">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0f172a]/75 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
              <h2 className="inline-flex items-center gap-2 text-base font-semibold text-slate-100">
                <ListVideo className="h-4 w-4 text-cyan-400" />
                <span>Danh sách tập</span>
              </h2>
              <span className="text-sm text-slate-400 tabular-nums">
                {movie.episodes.length} tập
              </span>
            </div>

            {movie.episodes.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Chưa có tập phim nào được đăng.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {movie.episodes.map((ep) => {
                  const isCurrent = activeEpisode?.id === ep.id;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => selectEpisode(ep.episode_number)}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color,color] duration-150 ${
                        isCurrent
                          ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                          : 'border-white/[0.08] bg-[#090d16]/70 text-slate-300 hover:border-cyan-400/40 hover:text-slate-100'
                      }`}
                    >
                      <span className="text-sm font-semibold tabular-nums">
                        Tập {ep.episode_number}
                      </span>
                      {(ep.title || ep.duration) && (
                        <span className="mt-0.5 line-clamp-1 w-full text-xs text-slate-400 tabular-nums">
                          {ep.title || ep.duration}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Phim khác */}
      {related.length > 0 && (
        <section className="mt-12 border-t border-white/[0.08] pt-8">
          <h2 className="text-[22px] font-bold tracking-tight text-slate-50">
            Phim AI khác
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {related.map((item) => (
              <MovieCard key={item.id} movie={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
