import { createClient } from '@/lib/supabase/client';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { vietnameseToSlug } from '@/lib/slug';

export interface UploadProgressOptions {
  file: File;
  folder: 'posters' | 'banners' | 'videos';
  onProgress?: (percent: number) => void;
}

const MAX_FREE_TIER_BYTES = 50 * 1024 * 1024; // 50MB theo giới hạn Supabase gói Free

export async function uploadFileWithProgress({
  file,
  folder,
  onProgress,
}: UploadProgressOptions): Promise<string> {
  const config = getSupabaseConfig();
  const supabase = createClient();

  if (!config || !supabase) {
    throw new Error('Chưa cấu hình kết nối Supabase.');
  }

  if (file.size > MAX_FREE_TIER_BYTES) {
    throw new Error(
      'Tệp vượt quá 50MB (giới hạn Supabase gói Free). Với video dài, hãy tải lên YouTube Không công khai hoặc Cloudflare R2 rồi dán link.'
    );
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error('Phiên đăng nhập Admin đã hết hạn. Vui lòng đăng nhập lại.');
  }

  const originalName = file.name || 'file';
  const lastDot = originalName.lastIndexOf('.');
  const rawBase = lastDot > 0 ? originalName.slice(0, lastDot) : originalName;
  const rawExt = lastDot > 0 ? originalName.slice(lastDot + 1).toLowerCase() : '';
  const safeBase = vietnameseToSlug(rawBase) || 'media';
  const safeExt = rawExt.replace(/[^a-z0-9]/g, '') || 'bin';
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const objectPath = `${folder}/${uniqueSuffix}-${safeBase}.${safeExt}`;

  const encodedPath = objectPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const uploadUrl = `${config.url.replace(/\/+$/, '')}/storage/v1/object/media/${encodedPath}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);
    xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`);
    xhr.setRequestHeader('apikey', config.anonKey);
    xhr.setRequestHeader('x-upsert', 'true');
    if (file.type) {
      xhr.setRequestHeader('Content-Type', file.type);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        let message = `Tải lên thất bại (mã ${xhr.status}).`;
        try {
          const body = JSON.parse(xhr.responseText) as { message?: string; error?: string };
          if (body.message || body.error) {
            message = body.message || body.error || message;
          }
        } catch {
          // Giữ thông báo mặc định
        }
        reject(new Error(message));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Lỗi kết nối mạng khi tải tệp lên Supabase Storage.'));
    };

    xhr.send(file);
  });

  const { data } = supabase.storage.from('media').getPublicUrl(objectPath);
  return data.publicUrl;
}
