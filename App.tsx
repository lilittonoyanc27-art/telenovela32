import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  History,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { EPISODE_LIST, EPISODES } from './episodesData';
import { StudySections } from './StudySections';
import { SubtitlePanel } from './SubtitlePanel';
import { formatSeconds } from './subtitleUtils';
import { TranslatableText } from './TranslatableText';
import type { EpisodeId, StudyTab, SubtitleItem } from './types';
import { YouTubePlayer, type YouTubePlayerHandle } from './YouTubePlayer';

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25] as const;
const STORAGE_KEY_EPISODE = 'mb_last_episode';
const STORAGE_KEY_TIMES = 'mb_saved_times_v1';

function loadSavedTimes(): Record<EpisodeId, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TIMES);
    if (!raw) return { cap31: 0, cap32: 0 };
    const parsed = JSON.parse(raw) as Partial<Record<EpisodeId, number>>;
    return {
      cap31: typeof parsed.cap31 === 'number' ? parsed.cap31 : 0,
      cap32: typeof parsed.cap32 === 'number' ? parsed.cap32 : 0,
    };
  } catch {
    return { cap31: 0, cap32: 0 };
  }
}

function loadInitialEpisode(): EpisodeId {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EPISODE);
    if (raw === 'cap31' || raw === 'cap32') return raw;
  } catch {
    // ignore
  }
  return 'cap31';
}

export default function App() {
  const [episodeId, setEpisodeId] = useState<EpisodeId>(loadInitialEpisode);
  const [savedTimes, setSavedTimes] = useState<Record<EpisodeId, number>>(loadSavedTimes);
  const [currentTime, setCurrentTime] = useState<number>(() => {
    const initialEp = loadInitialEpisode();
    return loadSavedTimes()[initialEp] || 0;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [activeStudyTab, setActiveStudyTab] = useState<StudyTab>('vocabulario');

  const playerRef = useRef<YouTubePlayerHandle | null>(null);
  const lastSavedSecRef = useRef<number>(-1);

  const episode = EPISODES[episodeId];
  const subtitles = episode.subtitles;

  // Determine the currently active subtitle based on playback time
  const activeIndex = useMemo(() => {
    if (subtitles.length === 0) return -1;
    let lo = 0;
    let hi = subtitles.length - 1;
    let ans = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (subtitles[mid].time <= currentTime + 0.35) {
        ans = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  }, [subtitles, currentTime]);

  const activeSubtitle =
    activeIndex >= 0 && activeIndex < subtitles.length
      ? subtitles[activeIndex]
      : subtitles[0];

  // Persist last watched timestamp to localStorage every ~1 second of change
  const handleTimeUpdate = useCallback(
    (sec: number) => {
      setCurrentTime(sec);
      const rounded = Math.floor(sec);
      if (Math.abs(rounded - lastSavedSecRef.current) >= 1) {
        lastSavedSecRef.current = rounded;
        setSavedTimes((prev) => {
          const next = { ...prev, [episodeId]: rounded };
          try {
            localStorage.setItem(STORAGE_KEY_TIMES, JSON.stringify(next));
          } catch {
            // ignore storage quota errors
          }
          return next;
        });
      }
    },
    [episodeId]
  );

  // Save active episode selection
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_EPISODE, episodeId);
    } catch {
      // ignore
    }
  }, [episodeId]);

  const handleSelectEpisode = (nextId: EpisodeId) => {
    if (nextId === episodeId) return;
    setEpisodeId(nextId);
    const restored = savedTimes[nextId] || 0;
    lastSavedSecRef.current = restored;
    setCurrentTime(restored);
    setIsPlaying(false);
  };

  const handleSeekToTime = useCallback((seconds: number) => {
    const safe = Math.max(0, seconds);
    playerRef.current?.seekTo(safe, true);
    setCurrentTime(safe);
    const videoSection = document.getElementById('video');
    if (videoSection) {
      const rect = videoSection.getBoundingClientRect();
      if (rect.top < -120 || rect.top > window.innerHeight * 0.5) {
        videoSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  const handleSeekToSubtitle = useCallback((sub: SubtitleItem) => {
    playerRef.current?.seekTo(sub.time, true);
    setCurrentTime(sub.time);
  }, []);

  const handleRepeatPhrase = () => {
    if (!activeSubtitle) return;
    playerRef.current?.seekTo(activeSubtitle.time, true);
    setCurrentTime(activeSubtitle.time);
  };

  const handlePrevPhrase = () => {
    if (subtitles.length === 0) return;
    const prevIdx = Math.max(0, activeIndex - 1);
    const target = subtitles[prevIdx];
    playerRef.current?.seekTo(target.time, true);
    setCurrentTime(target.time);
  };

  const handleNextPhrase = () => {
    if (subtitles.length === 0) return;
    const nextIdx = Math.min(subtitles.length - 1, activeIndex + 1);
    const target = subtitles[nextIdx];
    playerRef.current?.seekTo(target.time, true);
    setCurrentTime(target.time);
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    playerRef.current?.setPlaybackRate(rate);
  };

  const scrollToStudyTab = (tab: StudyTab) => {
    setActiveStudyTab(tab);
    const el = document.getElementById('estudio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const youtubeWithTimestamp = `${episode.youtubeUrl}&t=${Math.floor(currentTime)}s`;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#FDECE2] via-[#FFF1E8] to-[#FCE2DC] text-[#2B0A13]">
      {/* Top Navigation Bar — Clean 3-zone contract */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#4A0717] via-[#7A0E24] to-[#B91C1C] text-[#FFF7F2] border-b-2 border-[#F97316]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-8 h-17 flex items-center justify-between gap-8">
          <a
            href="#video"
            className="font-editorial text-2xl md:text-[26px] font-bold tracking-tight text-[#FFF7F2] whitespace-nowrap shrink-0"
          >
            Aprende español con Muñeca Brava
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-7 text-[15px] font-medium text-[#FFE4D4]"
          >
            <a
              href="#video"
              className="hover:text-[#FFA34D] transition-colors whitespace-nowrap shrink-0"
            >
              Video y subtítulos
            </a>
            <button
              type="button"
              onClick={() => scrollToStudyTab('vocabulario')}
              className="hover:text-[#FFA34D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Vocabulario
            </button>
            <button
              type="button"
              onClick={() => scrollToStudyTab('gramatica')}
              className="hover:text-[#FFA34D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Gramática
            </button>
            <button
              type="button"
              onClick={() => scrollToStudyTab('quiz')}
              className="hover:text-[#FFA34D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ejercicios
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => scrollToStudyTab('quiz')}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#EA580C] text-white hover:bg-[#D9480F] border border-[#FF9E44]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Practicar ahora
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-8 space-y-6">
        {/* Episode Switcher Strip */}
        <section
          aria-label="Selector de capítulos"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {EPISODE_LIST.map((ep) => {
            const isSelected = ep.id === episodeId;
            const epSavedTime = savedTimes[ep.id] || 0;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => handleSelectEpisode(ep.id)}
                aria-pressed={isSelected}
                className={`text-left rounded-xl p-5 border-2 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                  isSelected
                    ? 'bg-gradient-to-br from-[#5C0A1E] via-[#991B1B] to-[#C81E1E] text-[#FFF7F2] border-[#F97316] shadow-md'
                    : 'bg-[#FFF8F3] text-[#2B0A13] border-[#F1B696] hover:border-[#DC2626] hover:bg-[#FFF1E6]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h1
                    className={`font-editorial text-3xl font-bold leading-tight ${
                      isSelected ? 'text-[#FFF7F2]' : 'text-[#5C0A1E]'
                    }`}
                  >
                    {ep.title}
                  </h1>
                  <span
                    className={`text-sm font-mono tabular-nums font-semibold shrink-0 ${
                      isSelected ? 'text-[#FFAD5C]' : 'text-[#DC2626]'
                    }`}
                  >
                    {ep.durationLabel}
                  </span>
                </div>

                <p
                  className={`text-base mt-1.5 truncate ${
                    isSelected ? 'text-[#FFE4D4]' : 'text-[#66242D]'
                  }`}
                >
                  {ep.subtitle}
                </p>

                <div
                  className={`flex flex-wrap items-center gap-2 text-sm mt-3 tabular-nums ${
                    isSelected ? 'text-[#FFC085]' : 'text-[#9E3C26]'
                  }`}
                >
                  <span>{ep.subtitles.length} frases sincronizadas</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {epSavedTime > 0
                      ? `Último momento: ${formatSeconds(epSavedTime)}`
                      : 'Sin iniciar'}
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Video + Interactive Subtitles Workspace */}
        <section
          id="video"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start scroll-mt-20"
        >
          {/* Left Column: Large Video Player + Controls + Current Phrase */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-4">
            <YouTubePlayer
              ref={playerRef}
              videoId={episode.youtubeId}
              youtubeUrl={episode.youtubeUrl}
              episodeTitle={episode.title}
              initialTime={savedTimes[episodeId] || 0}
              playbackRate={playbackRate}
              onTimeUpdate={handleTimeUpdate}
              onPlayStateChange={setIsPlaying}
            />

            {/* Active Phrase Live Spotlight (clickable for Armenian translation) */}
            {activeSubtitle && (
              <div className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl px-5 py-4 space-y-2">
                <div className="flex items-center justify-between gap-3 text-sm text-[#8F3A2B]">
                  <span>
                    Frase actual · clic en el texto para ver la traducción al armenio
                  </span>
                  <span className="font-mono tabular-nums text-[#DC2626] font-semibold">
                    {activeSubtitle.timestamp}
                  </span>
                </div>
                <TranslatableText
                  key={`${episodeId}-${activeSubtitle.id}`}
                  es={activeSubtitle.es}
                  hy={activeSubtitle.hy}
                  showHintIcon
                  className="text-xl font-semibold text-[#5C0A1E] leading-snug"
                />
              </div>
            )}

            {/* Playback Controls Bar */}
            <div className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl p-4 sm:p-5 space-y-4">
              {/* Primary transport buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playerRef.current?.togglePlay()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#7A0E24] to-[#C81E1E] text-[#FFF7F2] text-sm font-semibold hover:from-[#5C0A1E] hover:to-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-4 h-4 text-[#FF9E44]" />
                        Pausar
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 text-[#FF9E44]" />
                        Reproducir
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handlePrevPhrase}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#EEB08E] text-[#4A0D1D] text-sm font-medium hover:bg-[#FFECDC] hover:border-[#EA580C] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#C81E1E]" />
                    Frase anterior
                  </button>

                  <button
                    type="button"
                    onClick={handleRepeatPhrase}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#EEB08E] text-[#4A0D1D] text-sm font-medium hover:bg-[#FFECDC] hover:border-[#EA580C] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4 text-[#EA580C]" />
                    Repetir frase
                  </button>

                  <button
                    type="button"
                    onClick={handleNextPhrase}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#EEB08E] text-[#4A0D1D] text-sm font-medium hover:bg-[#FFECDC] hover:border-[#EA580C] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Frase siguiente
                    <ChevronRight className="w-4 h-4 text-[#C81E1E]" />
                  </button>
                </div>

                {/* Live clock */}
                <div className="text-sm font-mono tabular-nums font-semibold text-[#8E1123]">
                  {formatSeconds(currentTime)} / {episode.durationLabel}
                </div>
              </div>

              {/* Speed selector + Saved position + YouTube external link */}
              <div className="pt-3.5 border-t border-[#F5CEB8] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-medium text-[#7A2E2B] whitespace-nowrap">
                    Velocidad:
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 bg-[#FFE6D4] border border-[#F3BC9B] rounded-lg">
                    {PLAYBACK_RATES.map((rate) => {
                      const active = playbackRate === rate;
                      return (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => handleSpeedChange(rate)}
                          className={`px-3 py-1 rounded-md text-sm font-mono tabular-nums font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#EA580C] text-white'
                              : 'text-[#6B1228] hover:text-[#B91C1C]'
                          }`}
                        >
                          {rate}×
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm">
                  {currentTime > 5 && (
                    <button
                      type="button"
                      onClick={() => handleSeekToTime(0)}
                      className="inline-flex items-center gap-1.5 text-[#8E1123] hover:text-[#EA580C] font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <History className="w-4 h-4" />
                      Desde el inicio
                    </button>
                  )}

                  <a
                    href={youtubeWithTimestamp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#DC2626] hover:text-[#EA580C] transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Abrir en YouTube
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Synchronized Interactive Subtitles */}
          <div className="lg:col-span-5 xl:col-span-5">
            <SubtitlePanel
              subtitles={subtitles}
              activeIndex={activeIndex}
              onSeekToSubtitle={handleSeekToSubtitle}
            />
          </div>
        </section>

        {/* Full Spanish Study Studio for Active Episode */}
        <StudySections
          episodeId={episodeId}
          episodeTitle={episode.title}
          study={episode.study}
          activeTab={activeStudyTab}
          onTabChange={setActiveStudyTab}
          onJumpToTime={handleSeekToTime}
        />
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t-2 border-[#EA580C] bg-gradient-to-r from-[#4A0717] via-[#7A0E24] to-[#991B1B] py-6">
        <div className="max-w-[1380px] mx-auto px-5 md:px-8 flex flex-wrap items-center justify-between gap-4 text-sm text-[#FFE4D4]">
          <p className="font-semibold text-[#FFF7F2]">
            Aprende español con Muñeca Brava
          </p>
          <p>
            Español rioplatense interactivo · Traducciones al armenio integradas · Capítulos 31 y 32 completos
          </p>
        </div>
      </footer>
    </div>
  );
}
