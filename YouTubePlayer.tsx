import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { AlertTriangle, ExternalLink, Play } from 'lucide-react';

export interface YouTubePlayerHandle {
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seekTo: (seconds: number, autoPlay?: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
}

interface YouTubePlayerProps {
  videoId: string;
  youtubeUrl: string;
  episodeTitle: string;
  initialTime?: number;
  playbackRate: number;
  onTimeUpdate: (seconds: number) => void;
  onPlayStateChange: (isPlaying: boolean) => void;
  onReady?: () => void;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  setPlaybackRate: (rate: number) => void;
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTGlobal>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    const prevCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      }
    };

    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => reject(new Error('Error cargando YouTube API'));
      document.head.appendChild(script);
    }

    const timeout = window.setTimeout(() => {
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      }
    }, 8000);

    const checkInterval = window.setInterval(() => {
      if (window.YT && window.YT.Player) {
        window.clearInterval(checkInterval);
        window.clearTimeout(timeout);
        resolve(window.YT);
      }
    }, 150);
  });

  return ytApiPromise;
}

export const YouTubePlayer = forwardRef<YouTubePlayerHandle, YouTubePlayerProps>(
  function YouTubePlayer(
    {
      videoId,
      youtubeUrl,
      episodeTitle,
      initialTime = 0,
      playbackRate,
      onTimeUpdate,
      onPlayStateChange,
      onReady,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const isReadyRef = useRef(false);
    const currentVideoIdRef = useRef(videoId);
    const playbackRateRef = useRef(playbackRate);

    // Fallback internal timer when YouTube blocks embedding (error 101/150/etc.)
    const [embedError, setEmbedError] = useState<number | null>(null);
    const [fallbackPlaying, setFallbackPlaying] = useState(false);
    const fallbackTimeRef = useRef(initialTime);

    const onTimeUpdateRef = useRef(onTimeUpdate);
    const onPlayStateChangeRef = useRef(onPlayStateChange);
    const onReadyRef = useRef(onReady);

    useEffect(() => {
      onTimeUpdateRef.current = onTimeUpdate;
    }, [onTimeUpdate]);

    useEffect(() => {
      onPlayStateChangeRef.current = onPlayStateChange;
    }, [onPlayStateChange]);

    useEffect(() => {
      onReadyRef.current = onReady;
    }, [onReady]);

    useEffect(() => {
      playbackRateRef.current = playbackRate;
      if (isReadyRef.current && playerRef.current && embedError === null) {
        try {
          playerRef.current.setPlaybackRate(playbackRate);
        } catch {
          // Ignore if YouTube rejects rate change before play
        }
      }
    }, [playbackRate, embedError]);

    // Initialize YT Player once
    useEffect(() => {
      let cancelled = false;
      let pollId: number | null = null;

      loadYouTubeIframeApi()
        .then((YT) => {
          if (cancelled || !mountRef.current) return;

          // Create an inner element for YT.Player so React doesn't conflict with iframe replacement
          mountRef.current.innerHTML = '';
          const targetEl = document.createElement('div');
          targetEl.style.width = '100%';
          targetEl.style.height = '100%';
          mountRef.current.appendChild(targetEl);

          const player = new YT.Player(targetEl, {
            videoId: currentVideoIdRef.current,
            width: '100%',
            height: '100%',
            playerVars: {
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
              enablejsapi: 1,
              origin: window.location.origin,
              start: Math.floor(initialTime),
            },
            events: {
              onReady: (event) => {
                if (cancelled) return;
                isReadyRef.current = true;
                playerRef.current = event.target;
                try {
                  event.target.setPlaybackRate(playbackRateRef.current);
                } catch {
                  // ignore
                }
                onReadyRef.current?.();

                pollId = window.setInterval(() => {
                  if (!playerRef.current || !isReadyRef.current) return;
                  try {
                    const state = playerRef.current.getPlayerState();
                    if (state === 1 || state === 2 || state === 3) {
                      const t = playerRef.current.getCurrentTime();
                      if (typeof t === 'number' && !Number.isNaN(t)) {
                        fallbackTimeRef.current = t;
                        onTimeUpdateRef.current(t);
                      }
                    }
                  } catch {
                    // ignore transient polling errors
                  }
                }, 180);
              },
              onStateChange: (event) => {
                if (cancelled) return;
                const playing = event.data === 1;
                onPlayStateChangeRef.current(playing);
                if (playing) {
                  setEmbedError(null);
                  try {
                    event.target.setPlaybackRate(playbackRateRef.current);
                  } catch {
                    // ignore
                  }
                }
                try {
                  const t = event.target.getCurrentTime();
                  if (typeof t === 'number' && !Number.isNaN(t)) {
                    fallbackTimeRef.current = t;
                    onTimeUpdateRef.current(t);
                  }
                } catch {
                  // ignore
                }
              },
              onError: (event) => {
                if (cancelled) return;
                setEmbedError(event.data);
                onPlayStateChangeRef.current(false);
              },
            },
          });

          playerRef.current = player;
        })
        .catch(() => {
          if (!cancelled) {
            setEmbedError(150);
          }
        });

      return () => {
        cancelled = true;
        if (pollId !== null) window.clearInterval(pollId);
        isReadyRef.current = false;
        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {
            // ignore
          }
          playerRef.current = null;
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Switch video cleanly when episode changes
    useEffect(() => {
      if (currentVideoIdRef.current === videoId) return;
      currentVideoIdRef.current = videoId;
      setEmbedError(null);
      setFallbackPlaying(false);
      fallbackTimeRef.current = initialTime;

      if (isReadyRef.current && playerRef.current) {
        try {
          playerRef.current.cueVideoById({
            videoId,
            startSeconds: Math.floor(initialTime),
          });
          onPlayStateChangeRef.current(false);
          onTimeUpdateRef.current(initialTime);
        } catch {
          // ignore
        }
      }
    }, [videoId, initialTime]);

    // Fallback internal timer when embed is blocked
    useEffect(() => {
      if (embedError === null || !fallbackPlaying) return;
      let lastTick = performance.now();
      const id = window.setInterval(() => {
        const now = performance.now();
        const deltaSec = ((now - lastTick) / 1000) * playbackRateRef.current;
        lastTick = now;
        fallbackTimeRef.current = Math.min(2460, fallbackTimeRef.current + deltaSec);
        onTimeUpdateRef.current(fallbackTimeRef.current);
      }, 200);
      return () => window.clearInterval(id);
    }, [embedError, fallbackPlaying]);

    useImperativeHandle(ref, () => ({
      play: () => {
        if (embedError !== null) {
          setFallbackPlaying(true);
          onPlayStateChangeRef.current(true);
          return;
        }
        if (isReadyRef.current && playerRef.current) {
          playerRef.current.playVideo();
        }
      },
      pause: () => {
        if (embedError !== null) {
          setFallbackPlaying(false);
          onPlayStateChangeRef.current(false);
          return;
        }
        if (isReadyRef.current && playerRef.current) {
          playerRef.current.pauseVideo();
        }
      },
      togglePlay: () => {
        if (embedError !== null) {
          setFallbackPlaying((prev) => {
            const next = !prev;
            onPlayStateChangeRef.current(next);
            return next;
          });
          return;
        }
        if (isReadyRef.current && playerRef.current) {
          try {
            const state = playerRef.current.getPlayerState();
            if (state === 1) {
              playerRef.current.pauseVideo();
            } else {
              playerRef.current.playVideo();
            }
          } catch {
            playerRef.current.playVideo();
          }
        }
      },
      seekTo: (seconds: number, autoPlay = true) => {
        const safe = Math.max(0, seconds);
        fallbackTimeRef.current = safe;
        onTimeUpdateRef.current(safe);

        if (embedError !== null) {
          if (autoPlay) {
            setFallbackPlaying(true);
            onPlayStateChangeRef.current(true);
          }
          return;
        }

        if (isReadyRef.current && playerRef.current) {
          playerRef.current.seekTo(safe, true);
          if (autoPlay) {
            playerRef.current.playVideo();
          }
        }
      },
      setPlaybackRate: (rate: number) => {
        playbackRateRef.current = rate;
        if (isReadyRef.current && playerRef.current && embedError === null) {
          try {
            playerRef.current.setPlaybackRate(rate);
          } catch {
            // ignore
          }
        }
      },
      getCurrentTime: () => {
        if (embedError === null && isReadyRef.current && playerRef.current) {
          try {
            return playerRef.current.getCurrentTime();
          } catch {
            return fallbackTimeRef.current;
          }
        }
        return fallbackTimeRef.current;
      },
    }));

    return (
      <div className="relative w-full aspect-video bg-[#22060D] rounded-xl overflow-hidden border-2 border-[#8E1123]">
        <div ref={mountRef} className="w-full h-full" />

        {embedError !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#5C0A1E] via-[#8E1123] to-[#3B0612] text-[#FFF7F2]">
            <AlertTriangle className="w-10 h-10 text-[#FF8C24] mb-3" />
            <h3 className="font-editorial text-3xl font-semibold text-[#FFF7F2] mb-2">
              Reproducción integrada restringida por YouTube
            </h3>
            <p className="text-base text-[#FFE3D3] max-w-md leading-relaxed mb-5">
              El propietario de {episodeTitle} desactivó la reproducción externa en esta ventana.
              Podés abrir el video original en YouTube o usar el temporizador sincronizado para seguir los subtítulos.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#EA580C] to-[#DC2626] text-white text-sm font-semibold hover:from-[#D9480F] hover:to-[#B91C1C] transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir video original en YouTube
              </a>
              <button
                type="button"
                onClick={() => {
                  setFallbackPlaying((prev) => {
                    const next = !prev;
                    onPlayStateChangeRef.current(next);
                    return next;
                  });
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#FF943D]/70 text-[#FFF7F2] text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#FF943D]" />
                {fallbackPlaying ? 'Pausar lectura guiada' : 'Seguir subtítulos sin video'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);
