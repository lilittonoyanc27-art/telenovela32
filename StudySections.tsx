import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  GraduationCap,
  Headphones,
  HelpCircle,
  Languages,
  ListChecks,
  MessageSquareQuote,
  PenLine,
  Play,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { TranslatableText } from './TranslatableText';
import type {
  EpisodeStudyData,
  StudyTab,
  WordOrderItem,
} from './types';

interface StudySectionsProps {
  episodeId: string;
  episodeTitle: string;
  study: EpisodeStudyData;
  activeTab: StudyTab;
  onTabChange: (tab: StudyTab) => void;
  onJumpToTime: (seconds: number) => void;
}

const TABS: { id: StudyTab; label: string; icon: typeof BookOpen }[] = [
  { id: 'vocabulario', label: 'Vocabulario', icon: BookOpen },
  { id: 'expresiones', label: 'Expresiones argentinas', icon: MessageSquareQuote },
  { id: 'gramatica', label: 'Gramática', icon: GraduationCap },
  { id: 'comprension', label: 'Comprensión auditiva', icon: Headphones },
  { id: 'quiz', label: 'Quiz', icon: ListChecks },
  { id: 'completa', label: 'Completa la frase', icon: PenLine },
  { id: 'ordena', label: 'Ordena las palabras', icon: Shuffle },
];

function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function scrambleWordsRandomly(words: string[]): string[] {
  const result = fisherYatesShuffle(words);
  if (result.join(' ') === words.join(' ') && result.length > 1) {
    const first = result.shift()!;
    result.push(first);
  }
  return result;
}

function WordOrderCard({
  item,
  index,
  onJumpToTime,
}: {
  item: WordOrderItem;
  index: number;
  onJumpToTime: (seconds: number) => void;
}) {
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const scrambled = useMemo(
    () => scrambleWordsRandomly(item.words),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [item.id, shuffleSeed]
  );

  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [checked, setChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showSolution, setShowSolution] = useState(false);
  const [showHy, setShowHy] = useState(false);

  useEffect(() => {
    setSelectedIndices([]);
    setChecked('idle');
    setShowSolution(false);
    setShowHy(false);
  }, [item.id]);

  const builtSentence = selectedIndices.map((i) => scrambled[i]).join(' ');

  const handlePickWord = (idx: number) => {
    if (selectedIndices.includes(idx)) return;
    setSelectedIndices((prev) => [...prev, idx]);
    setChecked('idle');
  };

  const handleRemoveWord = (pos: number) => {
    setSelectedIndices((prev) => prev.filter((_, i) => i !== pos));
    setChecked('idle');
  };

  const handleCheck = () => {
    if (builtSentence.trim() === item.correctSentence.trim()) {
      setChecked('correct');
    } else {
      setChecked('wrong');
    }
  };

  const handleReset = () => {
    setSelectedIndices([]);
    setChecked('idle');
    setShowSolution(false);
    setShuffleSeed((s) => s + 1);
  };

  return (
    <div className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-[#8F3A2B]">
          <span className="font-semibold text-[#5C0A1E] tabular-nums">
            Oración {index + 1}
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onJumpToTime(item.time)}
            className="inline-flex items-center gap-1.5 text-[#DC2626] hover:text-[#EA580C] font-mono tabular-nums font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Escuchar en {item.timestamp}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowHy((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8E1123] hover:text-[#EA580C] cursor-pointer"
        >
          <Languages className="w-4 h-4" />
          {showHy ? 'Ocultar traducción' : 'Ver traducción al armenio'}
        </button>
      </div>

      {showHy && (
        <p className="font-hy animate-reveal text-base text-[#5C0A1E] bg-[#FFF0E3] border border-[#F5A87A] rounded-lg px-4 py-2.5">
          {item.hy}
        </p>
      )}

      {/* Construction zone */}
      <div
        className={`min-h-[64px] p-3.5 rounded-lg border transition-colors flex flex-wrap items-center gap-2.5 ${
          checked === 'correct'
            ? 'bg-emerald-50/85 border-emerald-500'
            : checked === 'wrong'
            ? 'bg-red-50/90 border-[#DC2626]'
            : 'bg-[#FFF0E3]/80 border-dashed border-[#EA580C]/70'
        }`}
      >
        {selectedIndices.length === 0 ? (
          <span className="text-base text-[#9A503E]">
            Tocá las palabras de abajo en orden para formar la oración...
          </span>
        ) : (
          selectedIndices.map((wordIdx, pos) => (
            <button
              key={`${wordIdx}-${pos}`}
              type="button"
              onClick={() => handleRemoveWord(pos)}
              title="Quitar palabra"
              className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#7A0E24] to-[#B91C1C] text-[#FFF7F2] text-base font-medium hover:from-[#5C0A1E] hover:to-[#991B1B] transition-colors cursor-pointer"
            >
              {scrambled[wordIdx]}
            </button>
          ))
        )}
      </div>

      {/* Scrambled word bank */}
      <div className="flex flex-wrap gap-2.5">
        {scrambled.map((word, idx) => {
          const used = selectedIndices.includes(idx);
          return (
            <button
              key={`${word}-${idx}`}
              type="button"
              disabled={used}
              onClick={() => handlePickWord(idx)}
              className={`px-3.5 py-2 rounded-lg text-base font-medium border transition-all ${
                used
                  ? 'bg-[#F8E4D8] text-[#B88B7C] border-[#EFCAB5] cursor-not-allowed'
                  : 'bg-[#FFF8F3] text-[#2B0A13] border-[#EEB08E] hover:border-[#DC2626] hover:bg-[#FFECDC] cursor-pointer'
              }`}
            >
              {word}
            </button>
          );
        })}
      </div>

      {/* Actions & feedback */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={selectedIndices.length === 0}
            onClick={handleCheck}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-[#EA580C] to-[#DC2626] text-white hover:from-[#D9480F] hover:to-[#B91C1C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Comprobar
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-[#EEB08E] text-[#5C0A1E] hover:bg-[#FFECDC] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#EA580C]" />
            Reiniciar y mezclar
          </button>
          <button
            type="button"
            onClick={() => setShowSolution((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-[#B91C1C] hover:bg-[#FFECDC] transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            {showSolution ? 'Ocultar solución' : 'Ver solución'}
          </button>
        </div>

        {checked === 'correct' && (
          <div className="inline-flex items-center gap-1.5 text-base font-semibold text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-700" />
            Correcto
          </div>
        )}
        {checked === 'wrong' && (
          <div className="inline-flex items-center gap-1.5 text-base font-semibold text-[#B91C1C]">
            <XCircle className="w-5 h-5 text-[#DC2626]" />
            Incorrecto, intentá de nuevo
          </div>
        )}
      </div>

      {showSolution && (
        <div className="animate-reveal pt-3 border-t border-[#F5CEB8]">
          <p className="text-sm text-[#8F3A2B] mb-1.5">
            Oración correcta (clic para ver la traducción al armenio):
          </p>
          <TranslatableText
            es={item.correctSentence}
            hy={item.hy}
            showHintIcon
            className="text-base font-semibold text-[#5C0A1E]"
          />
        </div>
      )}
    </div>
  );
}

export function StudySections({
  episodeId,
  episodeTitle,
  study,
  activeTab,
  onTabChange,
  onJumpToTime,
}: StudySectionsProps) {
  // Comprehension state
  const [revealedHints, setRevealedHints] = useState<Set<string>>(() => new Set());
  const [revealedAnswers, setRevealedAnswers] = useState<Set<string>>(() => new Set());

  // Quiz state + random option order shuffle nonce
  const [quizSelected, setQuizSelected] = useState<Record<string, number>>({});
  const [quizOptionHyOpen, setQuizOptionHyOpen] = useState<Set<string>>(() => new Set());
  const [quizShuffleNonce, setQuizShuffleNonce] = useState(0);

  // Fill-in-the-blank state + random option order shuffle nonce
  const [fillValues, setFillValues] = useState<Record<string, string>>({});
  const [fillChecked, setFillChecked] = useState<Record<string, boolean>>({});
  const [fillShuffleNonce, setFillShuffleNonce] = useState(0);

  // Reset exercise state & re-randomize option orders when switching episode
  useEffect(() => {
    setRevealedHints(new Set());
    setRevealedAnswers(new Set());
    setQuizSelected({});
    setQuizOptionHyOpen(new Set());
    setQuizShuffleNonce((n) => n + 1);
    setFillValues({});
    setFillChecked({});
    setFillShuffleNonce((n) => n + 1);
  }, [episodeId]);

  // Shuffled quiz options: each question gets a random order of its 4 options with exact correctIndex tracked
  const shuffledQuiz = useMemo(() => {
    return study.quiz.map((q) => {
      const tagged = q.options.map((opt, idx) => ({
        ...opt,
        isCorrect: idx === q.correctIndex,
      }));
      const shuffledOptions = fisherYatesShuffle(tagged);
      const correctIndex = shuffledOptions.findIndex((o) => o.isCorrect);
      return {
        ...q,
        options: shuffledOptions,
        correctIndex,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [study.quiz, quizShuffleNonce]);

  // Shuffled fill-in-the-blank word options so the right answer is never stuck in the first position
  const shuffledCompleta = useMemo(() => {
    return study.completa.map((item) => ({
      ...item,
      options: fisherYatesShuffle(item.options),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [study.completa, fillShuffleNonce]);

  const quizAnsweredCount = Object.keys(quizSelected).length;
  const quizCorrectCount = shuffledQuiz.reduce((acc, q) => {
    if (quizSelected[q.id] === q.correctIndex) return acc + 1;
    return acc;
  }, 0);

  const fillCorrectCount = shuffledCompleta.reduce((acc, item) => {
    if (
      fillChecked[item.id] &&
      (fillValues[item.id] || '').trim().toLowerCase() === item.answer.toLowerCase()
    ) {
      return acc + 1;
    }
    return acc;
  }, 0);

  const toggleSetItem = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    key: string
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <section id="estudio" className="pt-8 pb-16 space-y-8">
      {/* Section Header + Episode Synopsis */}
      <div className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#5C0A1E] via-[#8E1123] to-[#C81E1E] px-6 md:px-7 py-5 flex flex-wrap items-baseline justify-between gap-3 border-b-2 border-[#EA580C]">
          <div>
            <p className="text-sm font-semibold text-[#FFB266]">
              Taller de estudio · {episodeTitle}
            </p>
            <h2 className="font-editorial text-4xl font-bold text-[#FFF7F2] mt-1">
              Practicá el español argentino del capítulo
            </h2>
          </div>
          <p className="text-sm text-[#FFE4D4]">
            Hacé clic en cualquier texto en español para abrir su traducción al armenio
          </p>
        </div>

        <div className="px-6 md:px-7 py-5">
          <TranslatableText
            es={study.summaryEs}
            hy={study.summaryHy}
            showHintIcon
            className="text-base md:text-[17px] leading-relaxed text-[#380F19]"
          />
        </div>
      </div>

      {/* Study Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Secciones de estudio"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b-2 border-[#F1B696]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-t-lg text-[15px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 -mb-[2px] ${
                isActive
                  ? 'border-[#5C0A1E] text-white bg-gradient-to-r from-[#C81E1E] to-[#EA580C]'
                  : 'border-transparent text-[#6B1228] hover:text-[#B91C1C] hover:bg-[#FFE6D5]'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  isActive ? 'text-[#FFF7F2]' : 'text-[#EA580C]'
                }`}
              />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: VOCABULARIO */}
      {activeTab === 'vocabulario' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-reveal">
          {study.vocabulario.map((item) => (
            <article
              key={`${episodeId}-${item.word}`}
              className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl p-6 flex flex-col justify-between gap-4 hover:border-[#DC2626] transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-sm text-[#8F3A2B]">
                  <span className="font-medium">{item.partOfSpeech}</span>
                  <button
                    type="button"
                    onClick={() => onJumpToTime(item.time)}
                    className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#DC2626] hover:text-[#EA580C] cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {item.timestamp}
                  </button>
                </div>

                <TranslatableText
                  es={item.word}
                  hy={item.hy}
                  showHintIcon
                  className="font-editorial text-3xl font-bold text-[#5C0A1E]"
                />
              </div>

              <div className="pt-3.5 border-t border-[#F5CEB8]">
                <p className="text-xs font-semibold text-[#B91C1C] mb-1.5">En el capítulo:</p>
                <TranslatableText
                  es={`«${item.exampleEs}»`}
                  hy={item.exampleHy}
                  showHintIcon
                  className="text-base italic text-[#380F19]"
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 2: EXPRESIONES ARGENTINAS */}
      {activeTab === 'expresiones' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-reveal">
          {study.expresiones.map((item) => (
            <article
              key={`${episodeId}-${item.expression}`}
              className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl p-6 space-y-4 hover:border-[#DC2626] transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <TranslatableText
                  es={item.expression}
                  hy={item.hy}
                  showHintIcon
                  className="font-editorial text-3xl font-bold text-[#991B1B]"
                />
                <button
                  type="button"
                  onClick={() => onJumpToTime(item.time)}
                  className="inline-flex items-center gap-1 font-mono tabular-nums text-sm font-semibold text-[#EA580C] hover:text-[#B91C1C] shrink-0 pt-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {item.timestamp}
                </button>
              </div>

              <TranslatableText
                es={item.meaningEs}
                hy={item.meaningHy}
                className="text-base leading-relaxed text-[#4A1721]"
              />

              <div className="pt-3.5 border-t border-[#F5CEB8]">
                <p className="text-xs font-semibold text-[#B91C1C] mb-1.5">Ejemplo real:</p>
                <TranslatableText
                  es={`«${item.exampleEs}»`}
                  hy={item.exampleHy}
                  showHintIcon
                  className="text-base italic text-[#2B0A13]"
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: GRAMÁTICA */}
      {activeTab === 'gramatica' && (
        <div className="space-y-5 animate-reveal">
          {study.gramatica.map((point, idx) => (
            <article
              key={`${episodeId}-gram-${idx}`}
              className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl p-6 md:p-7 space-y-4"
            >
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#DC2626] tabular-nums">
                  Estructura 0{idx + 1}
                </p>
                <TranslatableText
                  es={point.titleEs}
                  hy={point.titleHy}
                  showHintIcon
                  className="font-editorial text-3xl font-bold text-[#5C0A1E]"
                />
              </div>

              <TranslatableText
                es={point.explanationEs}
                hy={point.explanationHy}
                className="text-base md:text-[17px] leading-relaxed text-[#3D121D]"
              />

              <div className="bg-[#FFEBE0] border border-[#F3A87E] rounded-lg px-4 py-3 font-mono text-sm md:text-base font-medium text-[#7A0E24]">
                {point.formulaEs}
              </div>

              <div className="space-y-2.5 pt-2">
                <p className="text-sm font-semibold text-[#8F3A2B]">
                  Ejemplos tomados de los subtítulos:
                </p>
                <div className="divide-y divide-[#F5CEB8]">
                  {point.examples.map((ex, exIdx) => (
                    <div
                      key={exIdx}
                      className="py-3 flex items-start justify-between gap-4"
                    >
                      <div className="flex-1">
                        <TranslatableText
                          es={`«${ex.es}»`}
                          hy={ex.hy}
                          showHintIcon
                          className="text-base md:text-[17px] text-[#2B0A13]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onJumpToTime(ex.time)}
                        className="inline-flex items-center gap-1 font-mono tabular-nums text-sm font-semibold text-[#EA580C] hover:text-[#B91C1C] shrink-0 pt-0.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {ex.timestamp}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 4: COMPRENSIÓN AUDITIVA */}
      {activeTab === 'comprension' && (
        <div className="space-y-4 animate-reveal">
          {study.comprension.map((q, idx) => {
            const hintOpen = revealedHints.has(q.id);
            const answerOpen = revealedAnswers.has(q.id);

            return (
              <article
                key={q.id}
                className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#8F3A2B]">
                  <span className="font-semibold text-[#5C0A1E] tabular-nums">
                    Pregunta {idx + 1} de {study.comprension.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onJumpToTime(q.time)}
                    className="inline-flex items-center gap-1.5 font-mono tabular-nums font-semibold text-[#DC2626] hover:text-[#EA580C] cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Escuchar escena ({q.timestamp})
                  </button>
                </div>

                <TranslatableText
                  es={q.questionEs}
                  hy={q.questionHy}
                  showHintIcon
                  className="text-lg md:text-xl font-semibold text-[#2B0A13] leading-snug"
                />

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleSetItem(setRevealedHints, q.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-[#EEB08E] text-[#5C0A1E] hover:bg-[#FFECDC] hover:border-[#EA580C] transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4 text-[#EA580C]" />
                    {hintOpen ? 'Ocultar pista' : 'Ver pista'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSetItem(setRevealedAnswers, q.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-[#7A0E24] to-[#C81E1E] text-[#FFF7F2] hover:from-[#5C0A1E] hover:to-[#991B1B] transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-[#FF9E44]" />
                    {answerOpen ? 'Ocultar respuesta' : 'Ver respuesta modelo'}
                  </button>
                </div>

                {hintOpen && (
                  <div className="animate-reveal bg-[#FFF0E3] border border-[#F5A87A] rounded-lg p-4">
                    <p className="text-xs font-semibold text-[#EA580C] mb-1">Pista:</p>
                    <TranslatableText
                      es={q.hintEs}
                      hy={q.hintHy}
                      showHintIcon
                      className="text-base text-[#4A1721]"
                    />
                  </div>
                )}

                {answerOpen && (
                  <div className="animate-reveal bg-[#FDE8E8] border border-[#E5989B] rounded-lg p-4">
                    <p className="text-xs font-semibold text-[#991B1B] mb-1">
                      Respuesta modelo:
                    </p>
                    <TranslatableText
                      es={q.answerEs}
                      hy={q.answerHy}
                      showHintIcon
                      className="text-base md:text-[17px] text-[#2B0A13] leading-relaxed"
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* TAB 5: QUIZ (Randomized option order on load & reset) */}
      {activeTab === 'quiz' && (
        <div className="space-y-5 animate-reveal">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FFEBE0] border border-[#F3A87E] rounded-xl px-5 py-4">
            <div className="text-base text-[#5C0A1E] tabular-nums">
              Respondidas: <strong>{quizAnsweredCount}</strong> / {shuffledQuiz.length}
              <span className="mx-2 text-[#EA580C]" aria-hidden="true">·</span>
              Aciertos: <strong className="text-emerald-800">{quizCorrectCount}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuizSelected({});
                setQuizOptionHyOpen(new Set());
                setQuizShuffleNonce((n) => n + 1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border border-[#E89B74] bg-[#FFF8F3] text-[#7A0E24] hover:bg-[#FFDDC8] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#DC2626]" />
              Reiniciar y mezclar opciones
            </button>
          </div>

          <div className="space-y-4">
            {shuffledQuiz.map((q, qIdx) => {
              const chosen = quizSelected[q.id];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;

              return (
                <article
                  key={`${q.id}-${quizShuffleNonce}`}
                  className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl p-6 space-y-4"
                >
                  <p className="text-sm font-semibold text-[#DC2626] tabular-nums">
                    Pregunta {qIdx + 1} de {shuffledQuiz.length}
                  </p>

                  <TranslatableText
                    es={q.questionEs}
                    hy={q.questionHy}
                    showHintIcon
                    className="text-lg font-semibold text-[#2B0A13] leading-snug"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {q.options.map((opt, optIdx) => {
                      const optKey = `${q.id}-${quizShuffleNonce}-${optIdx}`;
                      const showOptHy = quizOptionHyOpen.has(optKey);
                      const isChosen = chosen === optIdx;
                      const isRightOption = optIdx === q.correctIndex;

                      let style =
                        'bg-[#FFF8F3] border-[#EEB08E] hover:border-[#DC2626] hover:bg-[#FFF0E3] text-[#2B0A13]';
                      if (isAnswered) {
                        if (isRightOption) {
                          style =
                            'bg-emerald-50/90 border-emerald-500 text-emerald-950';
                        } else if (isChosen && !isRightOption) {
                          style = 'bg-red-50/90 border-[#DC2626] text-[#7A0E24]';
                        } else {
                          style = 'bg-[#FCEEE6] border-[#F0CEB9] text-[#84554C]';
                        }
                      }

                      return (
                        <div
                          key={optKey}
                          className={`rounded-lg border p-3.5 transition-colors ${style}`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setQuizSelected((prev) => ({
                                  ...prev,
                                  [q.id]: optIdx,
                                }))
                              }
                              className="flex-1 text-left text-base font-medium cursor-pointer flex items-start gap-2.5"
                            >
                              <span className="font-mono text-sm font-bold text-[#EA580C] mt-0.5 shrink-0">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <span>{opt.es}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleSetItem(setQuizOptionHyOpen, optKey)}
                              title="Ver traducción al armenio"
                              aria-label="Traducir opción al armenio"
                              className={`p-1.5 rounded-md shrink-0 transition-colors cursor-pointer ${
                                showOptHy
                                  ? 'text-[#7A0E24] bg-[#FFE0C9]'
                                  : 'text-[#C81E1E]/75 hover:text-[#7A0E24]'
                              }`}
                            >
                              <Languages className="w-4 h-4" />
                            </button>
                          </div>

                          {showOptHy && (
                            <p className="font-hy animate-reveal mt-2.5 pt-2 border-t border-black/10 text-sm text-[#5C0A1E]">
                              {opt.hy}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`animate-reveal rounded-lg p-4 border space-y-2 ${
                        isCorrect
                          ? 'bg-emerald-50/80 border-emerald-300'
                          : 'bg-red-50/85 border-[#F87171]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-base font-semibold">
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                            <span className="text-emerald-900">Correcto</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5 text-[#DC2626]" />
                            <span className="text-[#991B1B]">
                              Incorrecto · Respuesta correcta:{' '}
                              {q.options[q.correctIndex].es}
                            </span>
                          </>
                        )}
                      </div>
                      <TranslatableText
                        es={q.explanationEs}
                        hy={q.explanationHy}
                        showHintIcon
                        className="text-base text-[#3D121D]"
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: COMPLETA LA FRASE (Randomized option order on load & reset) */}
      {activeTab === 'completa' && (
        <div className="space-y-5 animate-reveal">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FFEBE0] border border-[#F3A87E] rounded-xl px-5 py-4">
            <div className="text-base text-[#5C0A1E] tabular-nums">
              Frases completadas correctamente:{' '}
              <strong className="text-emerald-800">{fillCorrectCount}</strong> /{' '}
              {shuffledCompleta.length}
            </div>
            <button
              type="button"
              onClick={() => {
                setFillValues({});
                setFillChecked({});
                setFillShuffleNonce((n) => n + 1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border border-[#E89B74] bg-[#FFF8F3] text-[#7A0E24] hover:bg-[#FFDDC8] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#DC2626]" />
              Reiniciar y mezclar opciones
            </button>
          </div>

          <div className="space-y-4">
            {shuffledCompleta.map((item, idx) => {
              const currentVal = fillValues[item.id] ?? '';
              const isChecked = !!fillChecked[item.id];
              const isRight =
                currentVal.trim().toLowerCase() === item.answer.toLowerCase();

              return (
                <article
                  key={`${item.id}-${fillShuffleNonce}`}
                  className="bg-[#FFF8F3] border border-[#F1B696] rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#8F3A2B]">
                    <span className="font-semibold text-[#5C0A1E] tabular-nums">
                      Frase {idx + 1} de {shuffledCompleta.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToTime(item.time)}
                      className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#DC2626] hover:text-[#EA580C] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Escuchar en {item.timestamp}
                    </button>
                  </div>

                  {/* Sentence with inline input */}
                  <div className="text-lg md:text-xl text-[#2B0A13] leading-relaxed flex flex-wrap items-baseline gap-2">
                    <span>{item.before}</span>
                    <input
                      type="text"
                      value={currentVal}
                      onChange={(e) => {
                        setFillValues((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }));
                        setFillChecked((prev) => ({ ...prev, [item.id]: false }));
                      }}
                      placeholder="..."
                      aria-label={`Completar frase ${idx + 1}`}
                      className={`w-40 px-3 py-1.5 text-lg font-semibold rounded-lg border focus:outline-none transition-colors ${
                        isChecked
                          ? isRight
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                            : 'bg-red-50 border-[#DC2626] text-[#991B1B]'
                          : 'bg-[#FFF0E3] border-[#EB9D72] text-[#5C0A1E] focus:border-[#DC2626]'
                      }`}
                    />
                    <span>{item.after}</span>
                  </div>

                  {/* Shuffled quick word choices */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {item.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setFillValues((prev) => ({ ...prev, [item.id]: opt }));
                          setFillChecked((prev) => ({ ...prev, [item.id]: true }));
                        }}
                        className={`px-3.5 py-2 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
                          currentVal.toLowerCase() === opt.toLowerCase()
                            ? 'bg-gradient-to-r from-[#7A0E24] to-[#B91C1C] text-[#FFF7F2] border-[#7A0E24]'
                            : 'bg-[#FFF8F3] text-[#5C0A1E] border-[#EEB08E] hover:bg-[#FFECDC] hover:border-[#DC2626]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={!currentVal.trim()}
                      onClick={() =>
                        setFillChecked((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-[#EA580C] to-[#DC2626] text-white hover:from-[#D9480F] hover:to-[#B91C1C] disabled:opacity-45 cursor-pointer"
                    >
                      Comprobar
                    </button>
                  </div>

                  {/* Hint (clickable for Armenian) */}
                  <div className="text-sm text-[#8F3A2B]">
                    <TranslatableText
                      es={`Pista: ${item.hintEs}`}
                      hy={item.hintHy}
                      showHintIcon
                      className="text-sm text-[#8F3A2B]"
                    />
                  </div>

                  {/* Checked feedback + clickable full translation */}
                  {isChecked && (
                    <div
                      className={`animate-reveal rounded-lg p-4 border space-y-2 ${
                        isRight
                          ? 'bg-emerald-50/80 border-emerald-300'
                          : 'bg-red-50/85 border-[#F87171]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-base font-semibold">
                        {isRight ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                            <span className="text-emerald-900">Correcto</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5 text-[#DC2626]" />
                            <span className="text-[#991B1B]">
                              Incorrecto · Palabra correcta: {item.answer}
                            </span>
                          </>
                        )}
                      </div>
                      <TranslatableText
                        es={item.fullEs}
                        hy={item.fullHy}
                        showHintIcon
                        className="text-base font-medium text-[#2B0A13]"
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 7: ORDENA LAS PALABRAS */}
      {activeTab === 'ordena' && (
        <div className="space-y-4 animate-reveal">
          {study.ordena.map((item, idx) => (
            <WordOrderCard
              key={item.id}
              item={item}
              index={idx}
              onJumpToTime={onJumpToTime}
            />
          ))}
        </div>
      )}
    </section>
  );
}
