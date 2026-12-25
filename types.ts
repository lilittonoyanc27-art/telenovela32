export type EpisodeId = 'cap31' | 'cap32';

export interface SubtitleItem {
  id: number;
  time: number; // seconds
  timestamp: string; // e.g. "0:00"
  es: string;
  hy: string;
}

export interface VocabItem {
  word: string;
  partOfSpeech: string;
  hy: string;
  exampleEs: string;
  exampleHy: string;
  timestamp: string;
  time: number;
}

export interface ArgentineExpression {
  expression: string;
  hy: string;
  meaningEs: string;
  meaningHy: string;
  exampleEs: string;
  exampleHy: string;
  timestamp: string;
  time: number;
}

export interface GrammarPoint {
  titleEs: string;
  titleHy: string;
  explanationEs: string;
  explanationHy: string;
  formulaEs: string;
  examples: {
    es: string;
    hy: string;
    timestamp: string;
    time: number;
  }[];
}

export interface ComprehensionQuestion {
  id: string;
  questionEs: string;
  questionHy: string;
  hintEs: string;
  hintHy: string;
  answerEs: string;
  answerHy: string;
  timestamp: string;
  time: number;
}

export interface QuizQuestion {
  id: string;
  questionEs: string;
  questionHy: string;
  options: {
    es: string;
    hy: string;
  }[];
  correctIndex: number;
  explanationEs: string;
  explanationHy: string;
}

export interface FillBlankItem {
  id: string;
  before: string;
  answer: string;
  after: string;
  fullEs: string;
  fullHy: string;
  options: string[];
  hintEs: string;
  hintHy: string;
  timestamp: string;
  time: number;
}

export interface WordOrderItem {
  id: string;
  words: string[];
  correctSentence: string;
  hy: string;
  timestamp: string;
  time: number;
}

export interface EpisodeStudyData {
  summaryEs: string;
  summaryHy: string;
  vocabulario: VocabItem[];
  expresiones: ArgentineExpression[];
  gramatica: GrammarPoint[];
  comprension: ComprehensionQuestion[];
  quiz: QuizQuestion[];
  completa: FillBlankItem[];
  ordena: WordOrderItem[];
}

export interface EpisodeConfig {
  id: EpisodeId;
  number: number;
  title: string;
  subtitle: string;
  youtubeId: string;
  youtubeUrl: string;
  durationLabel: string;
  subtitles: SubtitleItem[];
  study: EpisodeStudyData;
}

export type StudyTab =
  | 'vocabulario'
  | 'expresiones'
  | 'gramatica'
  | 'comprension'
  | 'quiz'
  | 'completa'
  | 'ordena';
