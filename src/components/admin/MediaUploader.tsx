'use client';

import { useRef, useState } from 'react';
import { Link2, Upload } from 'lucide-react';
import { uploadFileWithProgress } from '@/lib/storage';

interface MediaUploaderProps {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: 'posters' | 'banners' | 'videos';
  accept: string;
  placeholder: string;
  hint?: string;
}

export function MediaUploader({
  id,
  label,
  value,
  onChange,
  folder,
  accept,
  placeholder,
  hint,
}: MediaUploaderProps) {
  const [mode, setMode] = useState<'url' | 'upload'>('url');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    setProgress(0);

    try {
      const publicUrl = await uploadFileWithProgress({
        file,
        folder,
        onProgress: (pct) => setProgress(pct),
      });
      onChange(publicUrl);
      setMode('url');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Tải lên thất bại, vui lòng thử lại.'
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-200">
          {label}
        </label>

        <div className="inline-flex rounded-full border border-white/10 bg-[#090d16] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition-colors ${
              mode === 'url'
                ? 'bg-cyan-400 text-[#090d16]'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            <Link2 className="h-3 w-3" />
            <span>Dán link</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition-colors ${
              mode === 'upload'
                ? 'bg-cyan-400 text-[#090d16]'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            <Upload className="h-3 w-3" />
            <span>Upload file</span>
          </button>
        </div>
      </div>

      {mode === 'url' ? (
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-10 w-full rounded-xl border border-white/12 bg-[#090d16] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />
      ) : (
        <div className="rounded-xl border border-dashed border-cyan-400/35 bg-[#090d16]/80 p-3.5">
          <input
            ref={fileInputRef}
            id={`${id}-file`}
            type="file"
            accept={accept}
            disabled={uploading}
            onChange={(e) => void handleFileChange(e.target.files?.[0])}
            className="block w-full text-xs text-slate-300 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-cyan-400/20 file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-cyan-200 hover:file:bg-cyan-400/30 disabled:opacity-50"
          />

          {uploading && (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-cyan-300 tabular-nums">
                <span>Đang tải lên Supabase Storage...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 transition-[width] duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {hint && <p className="text-xs text-slate-400">{hint}</p>}

      {error && (
        <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200">
          {error}
        </p>
      )}
    </div>
  );
}
