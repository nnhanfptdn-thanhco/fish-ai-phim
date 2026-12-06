export type VideoSourceType = 'hls' | 'youtube' | 'gdrive' | 'iframe' | 'direct';

export interface ParsedVideoSource {
  type: VideoSourceType;
  src: string;
  label: string;
}

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id || null;
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const v = url.searchParams.get('v');
    if (v) return v;

    const segments = url.pathname.split('/').filter(Boolean);
    if (
      segments.length >= 2 &&
      (segments[0] === 'embed' ||
        segments[0] === 'shorts' ||
        segments[0] === 'live')
    ) {
      return segments[1] || null;
    }
  }

  return null;
}

function extractGoogleDriveId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  if (host !== 'drive.google.com' && host !== 'docs.google.com') {
    return null;
  }

  const fileMatch = url.pathname.match(/\/file\/d\/([^/]+)/);
  if (fileMatch?.[1]) {
    return fileMatch[1];
  }

  const queryId = url.searchParams.get('id');
  return queryId || null;
}

export function parseVideoSource(rawUrl: string): ParsedVideoSource {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { type: 'direct', src: '', label: 'Chưa có nguồn video' };
  }

  let parsed: URL | null = null;
  try {
    parsed = new URL(trimmed);
  } catch {
    // URL tương đối hoặc chuỗi đường dẫn
  }

  if (parsed) {
    const ytId = extractYouTubeId(parsed);
    if (ytId) {
      return {
        type: 'youtube',
        src: `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1`,
        label: 'YouTube',
      };
    }

    const driveId = extractGoogleDriveId(parsed);
    if (driveId) {
      return {
        type: 'gdrive',
        src: `https://drive.google.com/file/d/${driveId}/preview`,
        label: 'Google Drive',
      };
    }

    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    if (pathLower.endsWith('.m3u8')) {
      return { type: 'hls', src: trimmed, label: 'HLS Stream (.m3u8)' };
    }

    if (host.includes('vimeo.com') && !pathLower.endsWith('.mp4')) {
      const vimeoId = parsed.pathname.split('/').filter(Boolean).pop();
      const embedSrc =
        host === 'player.vimeo.com'
          ? trimmed
          : vimeoId
            ? `https://player.vimeo.com/video/${vimeoId}`
            : trimmed;
      return { type: 'iframe', src: embedSrc, label: 'Vimeo Embed' };
    }

    if (
      host.includes('dailymotion.com') ||
      pathLower.includes('/embed') ||
      pathLower.endsWith('/preview')
    ) {
      return { type: 'iframe', src: trimmed, label: 'Embed Iframe' };
    }

    if (pathLower.endsWith('.webm')) {
      return { type: 'direct', src: trimmed, label: 'Video WebM' };
    }

    if (pathLower.endsWith('.mp4') || pathLower.endsWith('.mov')) {
      return { type: 'direct', src: trimmed, label: 'Video MP4' };
    }
  } else if (trimmed.toLowerCase().split('?')[0].endsWith('.m3u8')) {
    return { type: 'hls', src: trimmed, label: 'HLS Stream (.m3u8)' };
  }

  return { type: 'direct', src: trimmed, label: 'Video trực tiếp' };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

export function formatCount(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0';
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}K`;
  }
  return value.toLocaleString('vi-VN');
}
