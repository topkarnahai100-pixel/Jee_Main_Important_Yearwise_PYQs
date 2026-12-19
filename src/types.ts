export type Subject = 'Chemistry' | 'Maths';

export type QuestionType = 'single' | 'multiple' | 'numerical';

export type OptionId = 'A' | 'B' | 'C' | 'D';

export interface QuestionOption {
  id: OptionId;
  text: string;
}

export interface CropBox {
  x: number;
  y: number;
  width: number;
  height: number;
  coordinateSystem?: 'normalized_top_left';
}

export interface QuestionSource {
  sourcePdf: string;
  sourcePage: number;
  cropBox?: CropBox;
  cropBoxes?: Array<CropBox & { sourcePage?: number }>;
  cropVerified: boolean;
}

export interface Question {
  id: string;
  subject: Subject;
  chapter: string;
  topic?: string | null;
  year: number;
  date?: string;
  session?: string;
  questionNumber?: number;
  originalQuestionNumber?: number;
  type: QuestionType;
  isDemo: boolean;
  sourceLabel?: string;
  difficulty?: 'Easy' | 'Moderate' | 'Hard';
  prompt: string;
  options?: QuestionOption[];
  correctOptions?: OptionId[];
  numericalAnswer?: number | null;
  numericalAcceptedAnswers?: number[];
  numericalRange?: [number, number];
  numericalAnswerText?: string;
  numericalTolerance?: number;
  solution: string;
  source?: QuestionSource;
  needsReview?: boolean;
  reviewNote?: string;
}

export type ViewId =
  | 'dashboard'
  | 'bank'
  | 'chapters'
  | 'years'
  | 'custom'
  | 'full'
  | 'bookmarks'
  | 'results'
  | 'test';

export interface MarkingScheme {
  singleCorrect: number;
  singleIncorrect: number;
  multipleCorrect: number;
  multipleIncorrect: number;
  multiplePartialMode: 'none' | 'jee-adv';
  numericalCorrect: number;
  numericalIncorrect: number;
}

export type UserAnswer =
  | { kind: 'single'; option: OptionId | null }
  | { kind: 'multiple'; options: OptionId[] }
  | { kind: 'numerical'; value: string };

export type QuestionAttemptStatus =
  | 'not-visited'
  | 'unanswered'
  | 'answered'
  | 'marked'
  | 'answered-marked';

export interface ActiveTestState {
  testId: string;
  title: string;
  mode: 'custom' | 'chapter' | 'year' | 'full' | 'practice' | 'mistakes';
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, UserAnswer>;
  visitedIds: string[];
  markedIds: string[];
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: string;
  markingScheme: MarkingScheme;
}

export interface EvaluatedQuestionResult {
  questionId: string;
  subject: Subject;
  chapter: string;
  type: QuestionType;
  userAnswer: UserAnswer | undefined;
  status: 'correct' | 'incorrect' | 'partial' | 'unattempted';
  marksAwarded: number;
  maxMarks: number;
}

export interface ChapterStat {
  subject: Subject;
  chapter: string;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  partial: number;
  unattempted: number;
  marks: number;
  maxMarks: number;
  accuracy: number;
}

export interface TestResult {
  resultId: string;
  testId: string;
  title: string;
  mode: ActiveTestState['mode'];
  submittedAt: string;
  durationSeconds: number;
  timeTakenSeconds: number;
  markingScheme: MarkingScheme;
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  partial: number;
  unattempted: number;
  totalMarks: number;
  maxMarks: number;
  accuracy: number;
  questionResults: EvaluatedQuestionResult[];
  chapterBreakdown: ChapterStat[];
}

export interface MistakeRecord {
  questionId: string;
  count: number;
  lastMissedAt: string;
  lastResultId: string;
}

export interface QuestionFilters {
  subject: 'All' | Subject;
  chapters: string[];
  years: number[];
  types: QuestionType[];
  date: string;
  session: string;
  search: string;
}

export interface PersistedData {
  bookmarks: string[];
  activeTest: ActiveTestState | null;
  results: TestResult[];
  mistakes: Record<string, MistakeRecord>;
  defaultMarkingScheme: MarkingScheme;
  customQuestions: Question[] | null;
}
