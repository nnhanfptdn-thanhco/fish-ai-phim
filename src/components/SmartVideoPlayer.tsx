'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AspectRatio } from '@/types/database';
import { formatDuration, parseVideoSource } from '@/lib/video';

interface SmartVideoPlayerProps {
  videoUrl: string;
  aspectRatio: AspectRatio;
  posterUrl?: string | null;
  title: string;
  initialTime?: number;
  onProgress?: (currentTime: number) => void;
  onEnded?: () => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

export function SmartVideoPlayer({
  videoUrl,
  aspectRatio,
  posterUrl,
  title,
  initialTime = 0,
  onProgress,
  onEnded,
}: SmartVideoPlayerProps) {
  const source = useMemo(() => parseVideoSource(videoUrl), [videoUrl]);
  const isIframeSource =
    source.type === 'youtube' ||
    source.type === 'gdrive' ||
    source.type === 'iframe';

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialSeekAppliedRef = useRef(false);
  const lastProgressSentRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = setTimeout(() => {
      setControlsVisible(false);
      setSpeedMenuOpen(false);
    }, 2800);
  }, []);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (isPlaying) {
      scheduleHideControls();
    }
  }, [isPlaying, scheduleHideControls]);

  // Nạp nguồn video (HLS hoặc Direct MP4/WebM)
  useEffect(() => {
    if (isIframeSource || !source.src) return;
    const video = videoRef.current;
    if (!video) return;

    initialSeekAppliedRef.current = false;
    let hlsInstance: Hls | null = null;

    if (source.type === 'hls') {
      if (Hls.isSupported()) {
        hlsInstance = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
        });
        hlsInstance.loadSource(source.src);
        hlsInstance.attachMedia(video);
        hlsInstance.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            setErrorMessage(
              'Không thể phát luồng HLS (.m3u8). Vui lòng kiểm tra link hoặc CORS máy chủ.'
            );
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = source.src;
      } else {
        setErrorMessage('Trình duyệt hiện tại không hỗ trợ phát định dạng HLS (.m3u8).');
      }
    } else {
      video.src = source.src;
    }

    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, [isIframeSource, source.src, source.type]);

  // Lắng nghe thay đổi Fullscreen
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      void video.play().catch(() => {
        setErrorMessage('Trình duyệt chặn tự phát hoặc nguồn video chưa sẵn sàng.');
      });
    } else {
      video.pause();
    }
  }, []);

  const seekBy = useCallback((deltaSeconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const target = Math.max(
      0,
      Math.min(video.duration || 0, video.currentTime + deltaSeconds)
    );
    video.currentTime = target;
    setCurrentTime(target);
    revealControls();
  }, [revealControls]);

  const handleSeekInput = (value: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = value;
    setCurrentTime(value);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      video.volume = 0.7;
      setVolume(0.7);
    }
  };

  const handleVolumeChange = (nextVolume: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = nextVolume;
    video.muted = nextVolume === 0;
    setVolume(nextVolume);
    setIsMuted(nextVolume === 0);
  };

  const handleSpeedSelect = (rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
    setSpeedMenuOpen(false);
  };

  const toggleFullscreen = async () => {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Bỏ qua nếu thiết bị không hỗ trợ Fullscreen API
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const isVertical = aspectRatio === '9:16';

  const frameBoxClass = isVertical
    ? isFullscreen
      ? 'h-full w-auto aspect-[9/16] max-w-full'
      : 'aspect-[9/16] h-[68vh] sm:h-[74vh] max-h-[760px] max-w-full rounded-xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]'
    : isFullscreen
      ? 'h-full w-full'
      : 'aspect-video w-full';

  if (!source.src) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#060a12] p-6 text-center text-slate-300">
        <AlertCircle className="mb-3 h-8 w-8 text-cyan-400" />
        <p className="text-base font-medium">Tập phim này chưa có đường dẫn video.</p>
      </div>
    );
  }

  return (
    <div
      className={
        isVertical
          ? 'flex w-full justify-center rounded-2xl border border-white/[0.08] bg-[#05080f] px-3 py-4 sm:py-6'
          : 'w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#05080f]'
      }
    >
      <div
        ref={containerRef}
        onMouseMove={revealControls}
        onMouseLeave={() => {
          if (isPlaying) setControlsVisible(false);
          setSpeedMenuOpen(false);
        }}
        onTouchStart={revealControls}
        className={`relative overflow-hidden bg-black select-none ${frameBoxClass}`}
      >
        {isIframeSource ? (
          <iframe
            src={source.src}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <>
            <video
              ref={videoRef}
              poster={posterUrl || undefined}
              playsInline
              preload="metadata"
              onClick={togglePlay}
              onDoubleClick={toggleFullscreen}
              onLoadedMetadata={() => {
                const video = videoRef.current;
                if (!video) return;
                setDuration(Number.isFinite(video.duration) ? video.duration : 0);
                if (
                  !initialSeekAppliedRef.current &&
                  initialTime > 3 &&
                  video.duration > initialTime + 2
                ) {
                  video.currentTime = initialTime;
                  setCurrentTime(initialTime);
                  initialSeekAppliedRef.current = true;
                }
              }}
              onTimeUpdate={() => {
                const video = videoRef.current;
                if (!video) return;
                const now = video.currentTime;
                setCurrentTime(now);
                if (
                  onProgress &&
                  Math.abs(now - lastProgressSentRef.current) >= 3
                ) {
                  lastProgressSentRef.current = now;
                  onProgress(now);
                }
              }}
              onPlay={() => {
                setIsPlaying(true);
                setIsBuffering(false);
                scheduleHideControls();
              }}
              onPause={() => {
                setIsPlaying(false);
                setControlsVisible(true);
                if (videoRef.current && onProgress) {
                  onProgress(videoRef.current.currentTime);
                }
              }}
              onWaiting={() => setIsBuffering(true)}
              onCanPlay={() => setIsBuffering(false)}
              onEnded={() => {
                setIsPlaying(false);
                setControlsVisible(true);
                onEnded?.();
              }}
              onError={() => {
                setIsPlaying(false);
                setIsBuffering(false);
                setErrorMessage(
                  'Không thể tải video từ đường dẫn này. Hãy kiểm tra lại link video trong trang quản trị.'
                );
              }}
              className="h-full w-full cursor-pointer object-contain"
            />

            {/* Nút Play lớn giữa màn hình khi đang tạm dừng */}
            {!isPlaying && !errorMessage && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Phát video"
                className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-cyan-400/95 text-[#090d16] shadow-[0_0_32px_rgba(34,211,238,0.65)] transition-transform duration-150 hover:scale-105"
              >
                <Play className="h-7 w-7 translate-x-0.5 fill-current" />
              </button>
            )}

            {/* Vòng xoay tải buffer */}
            {isBuffering && isPlaying && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
              >
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400" />
              </div>
            )}

            {/* Thông báo lỗi tải nguồn */}
            {errorMessage && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090d16]/90 p-6 text-center">
                <AlertCircle className="mb-3 h-9 w-9 text-rose-400" />
                <p className="max-w-sm text-sm leading-relaxed text-slate-200">
                  {errorMessage}
                </p>
              </div>
            )}

            {/* Thanh điều khiển video tùy chỉnh */}
            <div
              className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 pb-3 pt-10 transition-opacity duration-200 sm:px-4 ${
                controlsVisible || !isPlaying
                  ? 'opacity-100'
                  : 'pointer-events-none opacity-0'
              }`}
            >
              {/* Thanh tua tiến độ */}
              <div className="mb-2.5 flex items-center">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  value={Math.min(currentTime, duration || 100)}
                  onChange={(e) => handleSeekInput(Number(e.target.value))}
                  aria-label="Thanh tiến độ video"
                  style={{
                    background: `linear-gradient(to right, #22d3ee ${progressPercent}%, rgba(255,255,255,0.22) ${progressPercent}%)`,
                  }}
                  className="fish-range h-1 w-full rounded-full"
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-slate-100">
                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-white/15"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => seekBy(-10)}
                    aria-label="Tua lùi 10 giây"
                    title="Tua lùi 10 giây"
                    className="flex h-8 items-center gap-1 rounded-lg px-1.5 text-xs font-medium transition-colors hover:bg-white/15"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline tabular-nums">10s</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => seekBy(10)}
                    aria-label="Tua tới 10 giây"
                    title="Tua tới 10 giây"
                    className="flex h-8 items-center gap-1 rounded-lg px-1.5 text-xs font-medium transition-colors hover:bg-white/15"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline tabular-nums">10s</span>
                  </button>

                  {/* Âm lượng */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                      className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-white/15"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-4 w-4 text-slate-300" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      aria-label="Âm lượng"
                      className="fish-range hidden w-16 sm:block"
                    />
                  </div>

                  <span className="ml-1 text-xs font-medium text-slate-300 tabular-nums">
                    {formatDuration(currentTime)} / {formatDuration(duration)}
                  </span>
                </div>

                <div className="relative flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSpeedMenuOpen((prev) => !prev)}
                    aria-label="Tốc độ phát"
                    className="h-8 rounded-lg px-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/15 tabular-nums"
                  >
                    {playbackRate}x
                  </button>

                  {speedMenuOpen && (
                    <div className="absolute bottom-10 right-9 flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0f172a]/95 py-1 shadow-xl backdrop-blur-md">
                      {SPEED_OPTIONS.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => handleSpeedSelect(rate)}
                          className={`px-3.5 py-1.5 text-left text-xs font-medium tabular-nums transition-colors ${
                            playbackRate === rate
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-white/15"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-4 w-4" />
                    ) : (
                      <Maximize className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
