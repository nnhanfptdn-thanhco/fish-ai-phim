'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ExternalLink,
  Film,
  ListVideo,
  LogOut,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { MovieWithEpisodeCount } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { normalizeVietnameseText } from '@/lib/slug';
import { formatCount } from '@/lib/video';
import { MediaImage } from '@/components/MediaImage';
import { EpisodeManager } from './EpisodeManager';
import { MovieFormModal } from './MovieFormModal';

interface AdminDashboardProps {
  initialMovies: MovieWithEpisodeCount[];
  adminEmail: string;
}

export function AdminDashboard({
  initialMovies,
  adminEmail,
}: AdminDashboardProps) {
  const router = useRouter();
  const [movies, setMovies] = useState<MovieWithEpisodeCount[]>(initialMovies);
  const [search, setSearch] = useState('');
  const [movieModalTarget, setMovieModalTarget] = useState<
    MovieWithEpisodeCount | 'new' | null
  >(null);
  const [episodesTarget, setEpisodesTarget] =
    useState<MovieWithEpisodeCount | null>(null);
  const [confirmDelete, setConfirmDelete] =
    useState<MovieWithEpisodeCount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refreshMovies = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from('movies')
      .select('*, episodes(count)')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (!error && data) {
      const mapped: MovieWithEpisodeCount[] = (
        data as Array<
          MovieWithEpisodeCount & { episodes?: Array<{ count: number }> | null }
        >
      ).map((row) => ({
        ...row,
        episode_count: Number(row.episodes?.[0]?.count ?? 0),
      }));
      setMovies(mapped);
    }
    router.refresh();
  }, [router]);

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/admin/login');
    router.refresh();
  };

  const handleDeleteMovie = async () => {
    if (!confirmDelete) return;
    const supabase = createClient();
    if (!supabase) return;

    setDeleting(true);
    const { error } = await supabase
      .from('movies')
      .delete()
      .eq('id', confirmDelete.id);

    setDeleting(false);
    if (!error) {
      setConfirmDelete(null);
      await refreshMovies();
    }
  };

  const stats = useMemo(() => {
    return movies.reduce(
      (acc, m) => {
        acc.episodes += m.episode_count;
        acc.views += m.views;
        acc.likes += m.likes;
        return acc;
      },
      { movies: movies.length, episodes: 0, views: 0, likes: 0 }
    );
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const q = normalizeVietnameseText(search);
    if (!q) return movies;
    return movies.filter((m) =>
      normalizeVietnameseText(`${m.title} ${m.slug} ${m.genre}`).includes(q)
    );
  }, [movies, search]);

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      {/* Tiêu đề & nút hành động */}
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Quản trị kho phim AI
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Đang đăng nhập với tài khoản{' '}
            <span className="font-medium text-cyan-300">{adminEmail}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMovieModalTarget('new')}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 px-5 text-sm font-bold text-[#090d16] shadow-[0_6px_22px_-6px_rgba(6,182,212,0.6)] hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm bộ phim</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-white/12 bg-[#0f172a] px-4 text-sm font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Thống kê tổng quan */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          { label: 'Tổng số bộ phim', value: formatCount(stats.movies) },
          { label: 'Tổng số tập phim', value: formatCount(stats.episodes) },
          { label: 'Tổng lượt xem', value: formatCount(stats.views) },
          { label: 'Tổng lượt thả tim', value: formatCount(stats.likes) },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-white/[0.08] bg-[#0f172a]/70 p-4"
          >
            <p className="text-xs font-medium text-slate-400">{card.label}</p>
            <p className="mt-1.5 text-2xl font-bold text-slate-50 tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Thanh tìm kiếm phim trong trang quản trị */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm phim để quản lý..."
            aria-label="Tìm phim trong quản trị"
            className="h-10 w-full rounded-full border border-white/12 bg-[#0f172a] pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <span className="text-sm text-slate-400 tabular-nums">
          Hiển thị {filteredMovies.length} bộ phim
        </span>
      </div>

      {/* Danh sách bộ phim */}
      {filteredMovies.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-white/[0.08] bg-[#0f172a]/50 px-6 py-14 text-center">
          <Film className="mb-3 h-10 w-10 text-cyan-400" />
          <p className="text-base font-semibold text-slate-100">
            {movies.length === 0
              ? 'Bạn chưa đăng tải bộ phim nào'
              : 'Không có phim khớp với tìm kiếm'}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {movies.length === 0
              ? 'Bấm nút "Thêm bộ phim" ở góc trên để tạo bộ phim AI đầu tiên.'
              : 'Thử xóa từ khóa tìm kiếm để xem toàn bộ danh sách.'}
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {filteredMovies.map((movie) => (
            <div
              key={movie.id}
              className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#0f172a]/70 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-xl border border-white/10">
                  <MediaImage
                    src={movie.poster_url || movie.banner_url}
                    alt={movie.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-bold text-slate-50">
                      {movie.title}
                    </h2>
                    {movie.is_featured && (
                      <span
                        title="Đang ghim lên Banner trang chủ"
                        className="inline-flex items-center gap-1 text-xs font-medium text-amber-300"
                      >
                        <Star className="h-3.5 w-3.5 fill-current" />
                        <span>Banner</span>
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 truncate text-xs text-slate-400 tabular-nums">
                    /{movie.slug} · {movie.genre} ·{' '}
                    {movie.status === 'completed' ? 'Hoàn thành' : 'Đang ra'} ·{' '}
                    {movie.aspect_ratio} · {movie.episode_count} tập ·{' '}
                    {formatCount(movie.views)} xem
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEpisodesTarget(movie)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  <ListVideo className="h-3.5 w-3.5" />
                  <span>Quản lý tập ({movie.episode_count})</span>
                </button>

                <Link
                  href={`/watch/${movie.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-white/12 px-3 text-xs font-medium text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Xem</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setMovieModalTarget(movie)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-white/12 px-3 text-xs font-medium text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Sửa</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmDelete(movie)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-white/12 px-3 text-xs font-medium text-rose-300 hover:border-rose-400/50 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Thêm / Sửa phim */}
      {movieModalTarget && (
        <MovieFormModal
          movie={movieModalTarget === 'new' ? null : movieModalTarget}
          onClose={() => setMovieModalTarget(null)}
          onSaved={() => {
            setMovieModalTarget(null);
            void refreshMovies();
          }}
        />
      )}

      {/* Modal Quản lý tập phim */}
      {episodesTarget && (
        <EpisodeManager
          movie={episodesTarget}
          onClose={() => setEpisodesTarget(null)}
          onChanged={() => void refreshMovies()}
        />
      )}

      {/* Modal Xác nhận xóa phim */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/12 bg-[#0f172a] p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-50">
              Xác nhận xóa bộ phim
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Bạn có chắc muốn xóa bộ phim{' '}
              <strong className="text-slate-100">{confirmDelete.title}</strong>?
              Toàn bộ các tập phim thuộc bộ phim này cũng sẽ bị xóa vĩnh viễn.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="h-10 rounded-full border border-white/12 px-5 text-sm font-medium text-slate-300 hover:bg-white/[0.06]"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteMovie()}
                className="h-10 rounded-full bg-rose-500 px-5 text-sm font-bold text-white hover:bg-rose-400 disabled:opacity-50"
              >
                {deleting ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
