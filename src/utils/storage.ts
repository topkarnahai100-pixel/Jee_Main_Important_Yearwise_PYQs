import { ActiveTestState, MarkingScheme, MistakeRecord, PersistedData, Question, TestResult } from '../types';

const STORAGE_KEY = 'jee_pyq_lab_v1';

export const DEFAULT_MARKING_SCHEME: MarkingScheme = {
  singleCorrect: 4,
  singleIncorrect: -1,
  multipleCorrect: 4,
  multipleIncorrect: -2,
  multiplePartialMode: 'none',
  numericalCorrect: 4,
  numericalIncorrect: 0,
};

export const INITIAL_PERSISTED_DATA: PersistedData = {
  bookmarks: [],
  activeTest: null,
  results: [],
  mistakes: {},
  defaultMarkingScheme: DEFAULT_MARKING_SCHEME,
  customQuestions: null,
};

export function loadPersistedData(): PersistedData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PERSISTED_DATA;
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    return {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      activeTest: parsed.activeTest ?? null,
      results: Array.isArray(parsed.results) ? parsed.results : [],
      mistakes: parsed.mistakes && typeof parsed.mistakes === 'object' ? parsed.mistakes : {},
      defaultMarkingScheme: {
        ...DEFAULT_MARKING_SCHEME,
        ...(parsed.defaultMarkingScheme ?? {}),
      },
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : null,
    };
  } catch {
    return INITIAL_PERSISTED_DATA;
  }
}

export function savePersistedData(data: PersistedData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Gracefully ignore storage quota / private mode failures
  }
}

export function updateMistakesFromResult(
  existing: Record<string, MistakeRecord>,
  result: TestResult
): Record<string, MistakeRecord> {
  const next: Record<string, MistakeRecord> = { ...existing };
  for (const qr of result.questionResults) {
    if (qr.status === 'incorrect' || qr.status === 'partial') {
      const prev = next[qr.questionId];
      next[qr.questionId] = {
        questionId: qr.questionId,
        count: (prev?.count ?? 0) + 1,
        lastMissedAt: result.submittedAt,
        lastResultId: result.resultId,
      };
    } else if (qr.status === 'correct' && next[qr.questionId]) {
      // Remove from active mistakes once answered correctly
      delete next[qr.questionId];
    }
  }
  return next;
}

export function createTestId(): string {
  return `test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createResultId(): string {
  return `res_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function exportUserDataJson(data: PersistedData): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      bookmarks: data.bookmarks,
      results: data.results,
      mistakes: data.mistakes,
      defaultMarkingScheme: data.defaultMarkingScheme,
    },
    null,
    2
  );
}

export function normalizeImportedQuestions(input: unknown): Question[] | null {
  // Format 1: { document, chapters, questions } PDF-crop schema
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    const obj = input as Record<string, unknown>;
    if (!Array.isArray(obj.questions) || obj.questions.length === 0) return null;
    const normalized: Question[] = [];
    for (const raw of obj.questions) {
      if (!raw || typeof raw !== 'object') return null;
      const q = raw as Record<string, unknown>;
      if (typeof q.id !== 'string' || typeof q.chapter !== 'string' || typeof q.year !== 'number') {
        return null;
      }
      const rawSubj = String(q.subject ?? '');
      const subject: Question['subject'] =
        rawSubj === 'Chemistry' ? 'Chemistry' : 'Maths';
      const type: Question['type'] =
        q.type === 'multiple' ? 'multiple' : q.type === 'numerical' ? 'numerical' : 'single';

      const optsRaw = Array.isArray(q.options) ? q.options : [];
      const options = optsRaw
        .map((o) => {
          if (!o || typeof o !== 'object') return null;
          const item = o as Record<string, unknown>;
          const id = String(item.id ?? '');
          if (!['A', 'B', 'C', 'D'].includes(id)) return null;
          return { id: id as 'A' | 'B' | 'C' | 'D', text: String(item.text ?? '') };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      let correctOptions: ('A' | 'B' | 'C' | 'D')[] | undefined;
      let numericalAnswer: number | null | undefined;
      let numericalAcceptedAnswers: number[] | undefined;
      let numericalRange: [number, number] | undefined;
      let numericalAnswerText: string | undefined;
      const ca = q.correctAnswer;

      if (type === 'numerical') {
        if (ca === null || ca === undefined || ca === '') {
          numericalAnswer = null;
        } else if (typeof ca === 'string' && /^\s*-?\d+(?:\.\d+)?\s+to\s+-?\d+(?:\.\d+)?\s*$/i.test(ca)) {
          const [a, b] = ca.split(/\bto\b/i).map((part) => Number(part.trim()));
          if (!Number.isNaN(a) && !Number.isNaN(b)) {
            const minVal = Math.min(a, b);
            const maxVal = Math.max(a, b);
            numericalRange = [minVal, maxVal];
            numericalAnswer = Number(((minVal + maxVal) / 2).toFixed(4));
            numericalAnswerText = ca.trim();
          } else {
            numericalAnswer = null;
          }
        } else if (typeof ca === 'string' && /\bor\b/i.test(ca)) {
          const parsedVals = ca
            .split(/\bor\b/i)
            .map((part) => Number(part.trim()))
            .filter((n) => !Number.isNaN(n));
          if (parsedVals.length > 0) {
            numericalAnswer = parsedVals[0];
            numericalAcceptedAnswers = parsedVals;
            numericalAnswerText = ca.trim();
          } else {
            numericalAnswer = null;
          }
        } else {
          const parsed = Number(ca);
          numericalAnswer = Number.isNaN(parsed) ? null : parsed;
          if (numericalAnswer !== null) {
            numericalAnswerText = String(ca).trim();
          }
        }
      } else if (Array.isArray(ca)) {
        correctOptions = ca.filter((x): x is 'A' | 'B' | 'C' | 'D' =>
          ['A', 'B', 'C', 'D'].includes(String(x))
        );
      } else if (typeof ca === 'string' && ['A', 'B', 'C', 'D'].includes(ca.trim())) {
        correctOptions = [ca.trim() as 'A' | 'B' | 'C' | 'D'];
      }

      const sourceObj =
        q.source && typeof q.source === 'object' ? (q.source as Question['source']) : undefined;

      normalized.push({
        id: q.id,
        subject,
        chapter: q.chapter,
        topic: typeof q.topic === 'string' ? q.topic : null,
        year: q.year,
        date: typeof q.examDate === 'string' ? q.examDate : typeof q.date === 'string' ? q.date : undefined,
        session: typeof q.session === 'string' ? q.session : undefined,
        questionNumber: typeof q.questionNumber === 'number' ? q.questionNumber : undefined,
        originalQuestionNumber:
          typeof q.originalQuestionNumber === 'number' ? q.originalQuestionNumber : undefined,
        type,
        isDemo: Boolean(q.isDemo ?? false),
        sourceLabel: sourceObj?.cropVerified ? 'PDF Crop' : undefined,
        prompt: typeof q.questionLatex === 'string' ? q.questionLatex : '',
        options: options.length > 0 ? options : undefined,
        correctOptions,
        numericalAnswer,
        numericalAcceptedAnswers,
        numericalRange,
        numericalAnswerText,
        numericalTolerance: type === 'numerical' ? 0.01 : undefined,
        solution: typeof q.solution === 'string' ? q.solution : 'No official solution included in the source PDF.',
        source: sourceObj,
        needsReview: Boolean(q.needsReview),
        reviewNote: typeof q.reviewNote === 'string' ? q.reviewNote : undefined,
      });
    }
    return normalized;
  }

  // Format 2: Legacy flat Question[] schema
  if (isValidQuestionArray(input)) {
    return input;
  }
  return null;
}

export function isValidQuestionArray(input: unknown): input is Question[] {
  if (!Array.isArray(input) || input.length === 0) return false;
  return input.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const q = item as Record<string, unknown>;
    const validSubject = q.subject === 'Chemistry' || q.subject === 'Maths';
    const validType = q.type === 'single' || q.type === 'multiple' || q.type === 'numerical';
    const hasCore =
      typeof q.id === 'string' &&
      validSubject &&
      typeof q.chapter === 'string' &&
      typeof q.year === 'number' &&
      validType &&
      typeof q.prompt === 'string' &&
      typeof q.solution === 'string';
    if (!hasCore) return false;
    if (q.type === 'numerical') {
      return typeof q.numericalAnswer === 'number' && !Number.isNaN(q.numericalAnswer);
    }
    return Array.isArray(q.options) && q.options.length >= 2 && Array.isArray(q.correctOptions) && q.correctOptions.length >= 1;
  });
}

export function buildEmptyAnswerState(activeTest: ActiveTestState | null): ActiveTestState | null {
  return activeTest;
}
