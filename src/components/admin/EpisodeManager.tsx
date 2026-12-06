'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { Episode, MovieWithEpisodeCount } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { parseVideoSource } from '@/lib/video';
import { MediaUploader } from './MediaUploader';

interface EpisodeManagerProps {
  movie: MovieWithEpisodeCount;
  onClose: () => void;
  onChanged: () => void;
}

export function EpisodeManager({
  movie,
  onClose,
  onChanged,
}: EpisodeManagerProps) {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingEpisode, setEditingEpisode] = useState<Episode | null>(null);

  const [episodeNumber, setEpisodeNumber] = useState('1');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchEpisodes = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    const { data, error: fetchError } = await supabase
      .from('episodes')
      .select('*')
      .eq('movie_id', movie.id)
      .order('episode_number', { ascending: true });

    if (!fetchError && data) {
      const list = data as Episode[];
      setEpisodes(list);
      const maxNum = list.reduce(
        (acc, ep) => Math.max(acc, Number(ep.episode_number)),
        0
      );
      setEpisodeNumber(String(maxNum + 1));
    }
    setLoading(false);
  }, [movie.id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchEpisodes();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchEpisodes]);

  const resetForm = (nextNumber: number) => {
    setEditingEpisode(null);
    setEpisodeNumber(String(nextNumber));
    setTitle('');
    setDuration('');
    setDescription('');
    setVideoUrl('');
    setError(null);
  };

  const startEdit = (ep: Episode) => {
    setEditingEpisode(ep);
    setEpisodeNumber(String(ep.episode_number));
    setTitle(ep.title);
    setDuration(ep.duration ?? '');
    setDescription(ep.description);
    setVideoUrl(ep.video_url);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedNum = Number.parseInt(episodeNumber, 10);
    if (!Number.isFinite(parsedNum) || parsedNum <= 0) {
      setError('Số tập phải là số nguyên dương.');
      return;
    }

    const cleanUrl = videoUrl.trim();
    if (!cleanUrl) {
      setError('Vui lòng nhập link video hoặc tải file video lên.');
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setSaving(true);
    const payload = {
      movie_id: movie.id,
      episode_number: parsedNum,
      title: title.trim(),
      duration: duration.trim() || null,
      description: description.trim(),
      video_url: cleanUrl,
    };

    const result = editingEpisode
      ? await supabase
          .from('episodes')
          .update(payload)
          .eq('id', editingEpisode.id)
      : await supabase.from('episodes').insert(payload);

    if (result.error) {
      if (result.error.code === '23505') {
        setError(`Tập số ${parsedNum} đã tồn tại trong bộ phim này.`);
      } else {
        setError(result.error.message || 'Không thể lưu tập phim.');
      }
      setSaving(false);
      return;
    }

    setSaving(false);
    await fetchEpisodes();
    resetForm(
      editingEpisode
        ? episodes.reduce(
            (acc, ep) => Math.max(acc, Number(ep.episode_number)),
            0
          ) + 1
        : parsedNum + 1
    );
    onChanged();
  };

  const handleSwapOrder = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= episodes.length) return;

    const currentEp = episodes[index];
    const swapEp = episodes[targetIndex];
    const supabase = createClient();
    if (!supabase) return;

    setError(null);
    const { error: rpcError } = await supabase.rpc('swap_episode_order', {
      p_episode_a: currentEp.id,
      p_episode_b: swapEp.id,
    });

    if (rpcError) {
      setError(rpcError.message || 'Không thể đổi thứ tự tập phim.');
      return;
    }

    await fetchEpisodes();
    onChanged();
  };

  const handleDelete = async (epId: string) => {
    const supabase = createClient();
    if (!supabase) return;

    setError(null);
    const { error: delError } = await supabase
      .from('episodes')
      .delete()
      .eq('id', epId);

    if (delError) {
      setError(delError.message || 'Không thể xóa tập phim.');
      return;
    }

    setDeletingId(null);
    if (editingEpisode?.id === epId) {
      resetForm(episodes.length);
    }
    await fetchEpisodes();
    onChanged();
  };

  const detectedSource = videoUrl.trim() ? parseVideoSource(videoUrl) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="episodes-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0f172a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2
              id="episodes-modal-title"
              className="text-lg font-bold text-slate-50"
            >
              Quản lý tập phim — {movie.title}
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              Khung hình {movie.aspect_ratio} · {episodes.length} tập hiện có
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng quản lý tập"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
          {/* Form thêm / sửa tập phim */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#090d16]/70 p-4 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">
                {editingEpisode
                  ? `Sửa Tập ${editingEpisode.episode_number}`
                  : 'Thêm tập mới'}
              </h3>
              {editingEpisode && (
                <button
                  type="button"
                  onClick={() =>
                    resetForm(
                      episodes.reduce(
                        (acc, ep) => Math.max(acc, Number(ep.episode_number)),
                        0
                      ) + 1
                    )
                  }
                  className="text-xs text-cyan-300 hover:text-cyan-200"
                >
                  + Chuyển sang thêm mới
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ep-number"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Số tập *
                </label>
                <input
                  id="ep-number"
                  type="number"
                  min={1}
                  required
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3 text-sm text-slate-100 tabular-nums focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ep-duration"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Thời lượng
                </label>
                <input
                  id="ep-duration"
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="03:45"
                  className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3 text-sm text-slate-100 placeholder:text-slate-500 tabular-nums focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ep-title"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Tên tập (tùy chọn)
              </label>
              <input
                id="ep-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Hành trình bắt đầu"
                className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ep-description"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Mô tả ngắn
              </label>
              <textarea
                id="ep-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Nội dung chính của tập này..."
                className="w-full rounded-xl border border-white/12 bg-[#090d16] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <MediaUploader
              id="ep-video-url"
              label="Nguồn Video *"
              value={videoUrl}
              onChange={setVideoUrl}
              folder="videos"
              accept="video/mp4,video/webm,video/quicktime"
              placeholder="Link .mp4, .m3u8, YouTube, Google Drive..."
              hint="Hỗ trợ YouTube (Không công khai), HLS (.m3u8), MP4/Cloudflare R2, Google Drive hoặc upload clip ngắn <= 50MB."
            />

            {detectedSource && (
              <p className="text-xs text-cyan-300">
                Định dạng nhận diện: <strong>{detectedSource.label}</strong>
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 text-sm font-bold text-[#090d16] hover:brightness-110 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>
                {saving
                  ? 'Đang lưu...'
                  : editingEpisode
                    ? 'Cập nhật tập phim'
                    : 'Thêm tập phim'}
              </span>
            </button>
          </form>

          {/* Danh sách tập hiện có */}
          <div className="space-y-3 lg:col-span-7">
            <h3 className="text-base font-semibold text-slate-100">
              Danh sách tập đã đăng
            </h3>

            {loading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="h-16 rounded-xl skeleton-shimmer" />
                ))}
              </div>
            ) : episodes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/12 p-8 text-center text-sm text-slate-400">
                Chưa có tập phim nào. Hãy điền biểu mẫu bên trái để thêm Tập 1.
              </div>
            ) : (
              <div className="space-y-2.5">
                {episodes.map((ep, idx) => {
                  const srcInfo = parseVideoSource(ep.video_url);
                  const isConfirmDelete = deletingId === ep.id;

                  return (
                    <div
                      key={ep.id}
                      className={`flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                        editingEpisode?.id === ep.id
                          ? 'border-cyan-400/60 bg-cyan-500/10'
                          : 'border-white/[0.08] bg-[#090d16]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-cyan-300 tabular-nums">
                            Tập {ep.episode_number}
                          </span>
                          {ep.title && (
                            <span className="truncate text-sm font-medium text-slate-100">
                              {ep.title}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-400 tabular-nums">
                          {srcInfo.label}
                          {ep.duration ? ` · ${ep.duration}` : ''} · {ep.views}{' '}
                          lượt xem
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => void handleSwapOrder(idx, -1)}
                          aria-label={`Đưa Tập ${ep.episode_number} lên`}
                          title="Đưa lên"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200 disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === episodes.length - 1}
                          onClick={() => void handleSwapOrder(idx, 1)}
                          aria-label={`Đưa Tập ${ep.episode_number} xuống`}
                          title="Đưa xuống"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200 disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(ep)}
                          aria-label={`Sửa Tập ${ep.episode_number}`}
                          title="Sửa tập"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        {isConfirmDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDelete(ep.id)}
                              className="h-8 rounded-lg bg-rose-500 px-2.5 text-xs font-semibold text-white hover:bg-rose-400"
                            >
                              Xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(null)}
                              className="h-8 rounded-lg border border-white/10 px-2 text-xs text-slate-300"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingId(ep.id)}
                            aria-label={`Xóa Tập ${ep.episode_number}`}
                            title="Xóa tập"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-rose-300 hover:border-rose-400/50 hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
