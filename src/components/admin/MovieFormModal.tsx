'use client';

import { useState, type FormEvent } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  MOVIE_GENRES,
  type AspectRatio,
  type MovieStatus,
  type MovieWithEpisodeCount,
} from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { vietnameseToSlug } from '@/lib/slug';
import { MediaImage } from '@/components/MediaImage';
import { MediaUploader } from './MediaUploader';

interface MovieFormModalProps {
  movie: MovieWithEpisodeCount | null;
  onClose: () => void;
  onSaved: () => void;
}

const EDITABLE_GENRES = MOVIE_GENRES.filter((g) => g !== 'Tất cả');

export function MovieFormModal({
  movie,
  onClose,
  onSaved,
}: MovieFormModalProps) {
  const isEditing = Boolean(movie);

  const [title, setTitle] = useState(movie?.title ?? '');
  const [slug, setSlug] = useState(movie?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [description, setDescription] = useState(movie?.description ?? '');
  const [genre, setGenre] = useState(movie?.genre ?? 'Viễn tưởng');
  const [status, setStatus] = useState<MovieStatus>(movie?.status ?? 'ongoing');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(
    movie?.aspect_ratio ?? '16:9'
  );
  const [isFeatured, setIsFeatured] = useState(movie?.is_featured ?? false);
  const [posterUrl, setPosterUrl] = useState(movie?.poster_url ?? '');
  const [bannerUrl, setBannerUrl] = useState(movie?.banner_url ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugTouched) {
      setSlug(vietnameseToSlug(value));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanTitle = title.trim();
    const cleanSlug = vietnameseToSlug(slug || cleanTitle);

    if (!cleanTitle) {
      setError('Vui lòng nhập tên bộ phim.');
      return;
    }
    if (!cleanSlug) {
      setError('Slug đường dẫn không hợp lệ.');
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError('Chưa kết nối Supabase.');
      return;
    }

    setSaving(true);

    const payload = {
      title: cleanTitle,
      slug: cleanSlug,
      description: description.trim(),
      genre,
      status,
      aspect_ratio: aspectRatio,
      is_featured: isFeatured,
      poster_url: posterUrl.trim() || null,
      banner_url: bannerUrl.trim() || null,
    };

    const result = isEditing && movie
      ? await supabase.from('movies').update(payload).eq('id', movie.id)
      : await supabase.from('movies').insert(payload);

    if (result.error) {
      if (result.error.code === '23505') {
        setError(
          `Đường dẫn slug "${cleanSlug}" đã tồn tại. Vui lòng đổi sang slug khác.`
        );
      } else {
        setError(result.error.message || 'Không thể lưu bộ phim.');
      }
      setSaving(false);
      return;
    }

    setSaving(false);
    onSaved();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="movie-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0f172a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <h2
            id="movie-modal-title"
            className="text-lg font-bold text-slate-50"
          >
            {isEditing ? `Chỉnh sửa: ${movie?.title}` : 'Thêm bộ phim mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="movie-title"
                className="mb-1.5 block text-sm font-medium text-slate-200"
              >
                Tên bộ phim *
              </label>
              <input
                id="movie-title"
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Ví dụ: Cá Chép Hóa Rồng AI"
                className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="movie-slug"
                  className="text-sm font-medium text-slate-200"
                >
                  Đường dẫn (slug) *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSlug(vietnameseToSlug(title));
                    setSlugTouched(false);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Tạo từ tên</span>
                </button>
              </div>
              <input
                id="movie-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                placeholder="ca-chep-hoa-rong-ai"
                className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="movie-genre"
                className="mb-1.5 block text-sm font-medium text-slate-200"
              >
                Thể loại
              </label>
              <select
                id="movie-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {EDITABLE_GENRES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="movie-status"
                className="mb-1.5 block text-sm font-medium text-slate-200"
              >
                Trạng thái
              </label>
              <select
                id="movie-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as MovieStatus)}
                className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                <option value="ongoing">Đang ra</option>
                <option value="completed">Hoàn thành</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="movie-aspect"
                className="mb-1.5 block text-sm font-medium text-slate-200"
              >
                Khung hình
              </label>
              <select
                id="movie-aspect"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                <option value="16:9">Ngang 16:9 (Điện ảnh)</option>
                <option value="9:16">Dọc 9:16 (Short/Reels)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="movie-description"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Mô tả bộ phim
            </label>
            <textarea
              id="movie-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tóm tắt nội dung hoặc công nghệ AI tạo nên bộ phim..."
              className="w-full rounded-xl border border-white/12 bg-[#090d16] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2.5">
              <MediaUploader
                id="movie-poster"
                label="Ảnh Poster (khuyên tỷ lệ 2:3)"
                value={posterUrl}
                onChange={setPosterUrl}
                folder="posters"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                placeholder="https://..."
              />
              {posterUrl && (
                <div className="aspect-[2/3] w-24 overflow-hidden rounded-xl border border-white/10">
                  <MediaImage
                    src={posterUrl}
                    alt="Xem trước poster"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <MediaUploader
                id="movie-banner"
                label="Ảnh Banner ngang (Hero 16:9)"
                value={bannerUrl}
                onChange={setBannerUrl}
                folder="banners"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                placeholder="https://..."
              />
              {bannerUrl && (
                <div className="aspect-video w-44 overflow-hidden rounded-xl border border-white/10">
                  <MediaImage
                    src={bannerUrl}
                    alt="Xem trước banner"
                    variant="banner"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/[0.08] bg-[#090d16]/70 px-4 py-3">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-cyan-400"
            />
            <div>
              <span className="block text-sm font-medium text-slate-100">
                Ghim lên Banner chính trang chủ
              </span>
              <span className="block text-xs text-slate-400">
                Ưu tiên hiển thị bộ phim này ở vị trí đầu trang chủ.
              </span>
            </div>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-full border border-white/12 px-5 text-sm font-medium text-slate-300 hover:bg-white/[0.06]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 px-6 text-sm font-bold text-[#090d16] hover:brightness-110 disabled:opacity-50"
            >
              {saving
                ? 'Đang lưu...'
                : isEditing
                  ? 'Lưu thay đổi'
                  : 'Tạo bộ phim'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
