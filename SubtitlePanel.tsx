import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Search,
  X,
} from 'lucide-react';
import type { SubtitleItem } from './types';

interface SubtitlePanelProps {
  subtitles: SubtitleItem[];
  activeIndex: number;
  onSeekToSubtitle: (sub: SubtitleItem) => void;
}

export function SubtitlePanel({
  subtitles,
  activeIndex,
  onSeekToSubtitle,
}: SubtitlePanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllTranslations, setShowAllTranslations] = useState(false);
  const [openIds, setOpenIds] = useState<Set<number>>(() => new Set());
  const [autoScroll, setAutoScroll] = useState(true);

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  // Reset open set & search when switching episodes
  useEffect(() => {
    setSearchQuery('');
    setOpenIds(new Set());
    setShowAllTranslations(false);
    if (listContainerRef.current) {
      listContainerRef.current.scrollTop = 0;
    }
  }, [subtitles]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSubtitles = useMemo(() => {
    if (!normalizedQuery) return subtitles;
    return subtitles.filter(
      (item) =>
        item.es.toLowerCase().includes(normalizedQuery) ||
        item.hy.toLowerCase().includes(normalizedQuery) ||
        item.timestamp.includes(normalizedQuery)
    );
  }, [subtitles, normalizedQuery]);

  // Smooth auto-scroll keeping active subtitle comfortably centered inside the subtitle container
  useEffect(() => {
    if (!autoScroll || normalizedQuery || activeIndex < 0) return;
    const activeItem = subtitles[activeIndex];
    if (!activeItem) return;
    const container = listContainerRef.current;
    const el = itemRefs.current.get(activeItem.id);
    if (!container || !el) return;

    const targetTop =
      el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;

    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, [activeIndex, autoScroll, normalizedQuery, subtitles]);

  const toggleItemTranslation = (id: number) => {
    if (showAllTranslations) {
      // Switch from "all open" into explicit set containing everything except the clicked one
      const next = new Set(subtitles.map((s) => s.id));
      next.delete(id);
      setShowAllTranslations(false);
      setOpenIds(next);
      return;
    }

    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleShowAll = () => {
    setShowAllTranslations(true);
    setOpenIds(new Set(subtitles.map((s) => s.id)));
  };

  const handleHideAll = () => {
    setShowAllTranslations(false);
    setOpenIds(new Set());
  };

  const activeSubtitleId =
    activeIndex >= 0 && activeIndex < subtitles.length
      ? subtitles[activeIndex].id
      : -1;

  return (
    <aside
      aria-label="Panel de subtítulos interactivos"
      className="flex flex-col bg-[#FFF8F3] border border-[#F1B696] rounded-xl overflow-hidden h-[560px] lg:h-[660px]"
    >
      {/* Panel header */}
      <div className="px-5 pt-4 pb-4 border-b-2 border-[#EA580C] bg-gradient-to-r from-[#5C0A1E] via-[#8E1123] to-[#B91C1C] text-[#FFF7F2] space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#FFF7F2] leading-tight">
              Subtítulos interactivos
            </h2>
            <p className="text-sm text-[#FFE2D1] mt-0.5 tabular-nums">
              {filteredSubtitles.length} de {subtitles.length} frases · Clic para traducir al armenio
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAutoScroll((prev) => !prev)}
            title={
              autoScroll
                ? 'Desactivar desplazamiento automático'
                : 'Activar desplazamiento automático'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
              autoScroll
                ? 'bg-[#EA580C] text-white border-[#FF9E44]/60 hover:bg-[#D9480F]'
                : 'bg-[#4A0717]/70 text-[#FFE2D1] border-[#FF9E44]/40 hover:bg-[#4A0717]'
            }`}
          >
            {autoScroll ? (
              <Lock className="w-3.5 h-3.5 text-[#FFF7F2]" />
            ) : (
              <LockOpen className="w-3.5 h-3.5" />
            )}
            Auto-scroll
          </button>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#B91C1C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar en los subtítulos..."
            aria-label="Buscar en los subtítulos"
            className="w-full pl-10 pr-9 py-2.5 text-base bg-[#FFF8F3] text-[#2B0A13] placeholder:text-[#9C6558] border border-[#F5B08B] rounded-lg focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/35 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#991B1B] hover:text-[#5C0A1E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Bulk translation actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShowAll}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#EA580C] text-white hover:bg-[#D9480F] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-4 h-4 text-[#FFF7F2]" />
            Mostrar todas las traducciones
          </button>
          <button
            type="button"
            onClick={handleHideAll}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#4A0717]/80 border border-[#FF9E44]/50 text-[#FFF7F2] hover:bg-[#3A0512] transition-colors cursor-pointer whitespace-nowrap"
          >
            <EyeOff className="w-4 h-4 text-[#FF9E44]" />
            Ocultar traducciones
          </button>
        </div>
      </div>

      {/* Scrollable subtitle items */}
      <div
        ref={listContainerRef}
        className="subtitle-scroll relative flex-1 overflow-y-auto divide-y divide-[#F7D7C4] px-3 py-2"
      >
        {filteredSubtitles.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <p className="text-base font-medium text-[#5C0A1E]">
              No se encontraron frases con «{searchQuery}»
            </p>
            <p className="text-sm text-[#8F4A3B] mt-1">
              Probá con otra palabra en español o armenio.
            </p>
          </div>
        ) : (
          filteredSubtitles.map((item) => {
            const isActive = item.id === activeSubtitleId;
            const isOpen = showAllTranslations || openIds.has(item.id);

            return (
              <div
                key={item.id}
                ref={(node) => {
                  if (node) {
                    itemRefs.current.set(item.id, node);
                  } else {
                    itemRefs.current.delete(item.id);
                  }
                }}
                className={`rounded-lg my-1.5 px-3.5 py-3 transition-colors duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FFEBDC] to-[#FFE2DF] ring-1 ring-[#EA580C]'
                    : 'hover:bg-[#FFF0E4]'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Clickable timecode */}
                  <button
                    type="button"
                    onClick={() => onSeekToSubtitle(item)}
                    title={`Ir al minuto ${item.timestamp}`}
                    className={`font-mono tabular-nums text-[13px] px-2.5 py-1 rounded-md shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C81E1E] ${
                      isActive
                        ? 'bg-[#DC2626] text-white font-semibold'
                        : 'bg-[#FFE4D1] text-[#8E1123] hover:bg-[#C81E1E] hover:text-white'
                    }`}
                  >
                    {item.timestamp}
                  </button>

                  {/* Clickable Spanish text */}
                  <button
                    type="button"
                    onClick={() => toggleItemTranslation(item.id)}
                    aria-expanded={isOpen}
                    className="flex-1 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E1E] rounded-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-[17px] leading-snug transition-colors ${
                          isActive
                            ? 'font-semibold text-[#5C0A1E]'
                            : 'text-[#2B0A13] group-hover:text-[#B91C1C]'
                        }`}
                      >
                        {item.es}
                      </span>
                      <span
                        className={`mt-1 shrink-0 transition-colors ${
                          isOpen
                            ? 'text-[#DC2626]'
                            : 'text-[#EA580C]/80 group-hover:text-[#B91C1C]'
                        }`}
                        aria-hidden="true"
                      >
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </div>

                    {isOpen && (
                      <p className="font-hy animate-reveal mt-2.5 pt-2 border-t border-[#F3B792] text-[15.5px] leading-relaxed text-[#5C0A1E]">
                        {item.hy}
                      </p>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
