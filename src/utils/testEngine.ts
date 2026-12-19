import {
  ActiveTestState,
  ChapterStat,
  EvaluatedQuestionResult,
  MarkingScheme,
  OptionId,
  Question,
  QuestionAttemptStatus,
  QuestionFilters,
  QuestionType,
  TestResult,
  UserAnswer,
} from '../types';
import { createResultId } from './storage';

export const YEARS_RANGE = [2026, 2025, 2024, 2023, 2022, 2021, 2020];

export function formatQuestionType(type: QuestionType): string {
  switch (type) {
    case 'single':
      return 'Single-correct MCQ';
    case 'multiple':
      return 'Multiple-correct MCQ';
    case 'numerical':
      return 'Numerical';
  }
}

export function formatQuestionTypeShort(type: QuestionType): string {
  switch (type) {
    case 'single':
      return 'Single MCQ';
    case 'multiple':
      return 'Multi MCQ';
    case 'numerical':
      return 'Numerical';
  }
}

export function formatNumericalAnswer(question: Question): string {
  if (question.numericalAnswerText) return question.numericalAnswerText;
  if (question.numericalRange) {
    return `${question.numericalRange[0]} to ${question.numericalRange[1]}`;
  }
  if (question.numericalAcceptedAnswers && question.numericalAcceptedAnswers.length > 1) {
    return question.numericalAcceptedAnswers.join(' or ');
  }
  if (question.numericalAnswer !== null && question.numericalAnswer !== undefined) {
    return String(question.numericalAnswer);
  }
  return 'Unavailable (Scan QR)';
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDateShort(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeShort(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function filterQuestions(questions: Question[], filters: QuestionFilters): Question[] {
  const query = filters.search.trim().toLowerCase();
  return questions.filter((q) => {
    if (filters.subject !== 'All' && q.subject !== filters.subject) return false;
    if (filters.chapters.length > 0 && !filters.chapters.includes(q.chapter)) return false;
    if (filters.years.length > 0 && !filters.years.includes(q.year)) return false;
    if (filters.types.length > 0 && !filters.types.includes(q.type)) return false;
    if (filters.date && (q.date ?? '') !== filters.date) return false;
    if (filters.session && (q.session ?? '') !== filters.session) return false;
    if (query) {
      const hay = `${q.id} ${q.subject} ${q.chapter} ${q.year} ${q.session ?? ''} ${q.date ?? ''} ${q.prompt} ${q.sourceLabel ?? ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function pickRandomUnique<T>(items: T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(Math.max(0, count), copy.length));
}

export function isAnswerFilled(answer: UserAnswer | undefined): boolean {
  if (!answer) return false;
  if (answer.kind === 'single') return answer.option !== null;
  if (answer.kind === 'multiple') return answer.options.length > 0;
  return answer.value.trim() !== '';
}

export function getQuestionAttemptStatus(
  questionId: string,
  state: ActiveTestState
): QuestionAttemptStatus {
  const visited = state.visitedIds.includes(questionId);
  const marked = state.markedIds.includes(questionId);
  const answered = isAnswerFilled(state.answers[questionId]);

  if (marked && answered) return 'answered-marked';
  if (marked) return 'marked';
  if (answered) return 'answered';
  if (visited) return 'unanswered';
  return 'not-visited';
}

export function evaluateSingleQuestion(
  question: Question,
  userAnswer: UserAnswer | undefined,
  scheme: MarkingScheme
): EvaluatedQuestionResult {
  const maxMarks =
    question.type === 'single'
      ? scheme.singleCorrect
      : question.type === 'multiple'
      ? scheme.multipleCorrect
      : scheme.numericalCorrect;

  const missingAnswerKey =
    (question.type === 'numerical' && (question.numericalAnswer === null || question.numericalAnswer === undefined)) ||
    (question.type !== 'numerical' && (!question.correctOptions || question.correctOptions.length === 0));

  if (!isAnswerFilled(userAnswer) || missingAnswerKey) {
    return {
      questionId: question.id,
      subject: question.subject,
      chapter: question.chapter,
      type: question.type,
      userAnswer,
      status: 'unattempted',
      marksAwarded: 0,
      maxMarks: missingAnswerKey ? 0 : maxMarks,
    };
  }

  if (question.type === 'single' && userAnswer?.kind === 'single') {
    const expected = question.correctOptions?.[0];
    if (userAnswer.option === expected) {
      return {
        questionId: question.id,
        subject: question.subject,
        chapter: question.chapter,
        type: question.type,
        userAnswer,
        status: 'correct',
        marksAwarded: scheme.singleCorrect,
        maxMarks,
      };
    }
    return {
      questionId: question.id,
      subject: question.subject,
      chapter: question.chapter,
      type: question.type,
      userAnswer,
      status: 'incorrect',
      marksAwarded: scheme.singleIncorrect,
      maxMarks,
    };
  }

  if (question.type === 'multiple' && userAnswer?.kind === 'multiple') {
    const correctSet = new Set<OptionId>(question.correctOptions ?? []);
    const chosen = Array.from(new Set<OptionId>(userAnswer.options));
    const hasWrong = chosen.some((opt) => !correctSet.has(opt));

    if (hasWrong) {
      return {
        questionId: question.id,
        subject: question.subject,
        chapter: question.chapter,
        type: question.type,
        userAnswer,
        status: 'incorrect',
        marksAwarded: scheme.multipleIncorrect,
        maxMarks,
      };
    }

    if (chosen.length === correctSet.size) {
      return {
        questionId: question.id,
        subject: question.subject,
        chapter: question.chapter,
        type: question.type,
        userAnswer,
        status: 'correct',
        marksAwarded: scheme.multipleCorrect,
        maxMarks,
      };
    }

    if (scheme.multiplePartialMode === 'jee-adv' && chosen.length > 0) {
      const partialMarks = Math.min(scheme.multipleCorrect, chosen.length);
      return {
        questionId: question.id,
        subject: question.subject,
        chapter: question.chapter,
        type: question.type,
        userAnswer,
        status: 'partial',
        marksAwarded: partialMarks,
        maxMarks,
      };
    }

    return {
      questionId: question.id,
      subject: question.subject,
      chapter: question.chapter,
      type: question.type,
      userAnswer,
      status: 'incorrect',
      marksAwarded: scheme.multipleIncorrect,
      maxMarks,
    };
  }

  if (question.type === 'numerical' && userAnswer?.kind === 'numerical') {
    const parsed = Number(userAnswer.value.trim());
    const tol = question.numericalTolerance ?? 0.01;
    const inRange =
      question.numericalRange !== undefined &&
      !Number.isNaN(parsed) &&
      parsed >= question.numericalRange[0] - tol &&
      parsed <= question.numericalRange[1] + tol;
    const acceptedList =
      question.numericalAcceptedAnswers && question.numericalAcceptedAnswers.length > 0
        ? question.numericalAcceptedAnswers
        : question.numericalAnswer !== null && question.numericalAnswer !== undefined
        ? [question.numericalAnswer]
        : [];
    if (!Number.isNaN(parsed) && (inRange || acceptedList.some((expected) => Math.abs(parsed - expected) <= tol))) {
      return {
        questionId: question.id,
        subject: question.subject,
        chapter: question.chapter,
        type: question.type,
        userAnswer,
        status: 'correct',
        marksAwarded: scheme.numericalCorrect,
        maxMarks,
      };
    }
    return {
      questionId: question.id,
      subject: question.subject,
      chapter: question.chapter,
      type: question.type,
      userAnswer,
      status: 'incorrect',
      marksAwarded: scheme.numericalIncorrect,
      maxMarks,
    };
  }

  return {
    questionId: question.id,
    subject: question.subject,
    chapter: question.chapter,
    type: question.type,
    userAnswer,
    status: 'unattempted',
    marksAwarded: 0,
    maxMarks,
  };
}

export function buildChapterBreakdown(results: EvaluatedQuestionResult[]): ChapterStat[] {
  const map = new Map<string, ChapterStat>();
  for (const r of results) {
    const key = `${r.subject}::${r.chapter}`;
    const existing = map.get(key) ?? {
      subject: r.subject,
      chapter: r.chapter,
      total: 0,
      attempted: 0,
      correct: 0,
      incorrect: 0,
      partial: 0,
      unattempted: 0,
      marks: 0,
      maxMarks: 0,
      accuracy: 0,
    };
    existing.total += 1;
    existing.maxMarks += r.maxMarks;
    existing.marks += r.marksAwarded;
    if (r.status === 'unattempted') {
      existing.unattempted += 1;
    } else {
      existing.attempted += 1;
      if (r.status === 'correct') existing.correct += 1;
      else if (r.status === 'partial') existing.partial += 1;
      else existing.incorrect += 1;
    }
    map.set(key, existing);
  }

  return Array.from(map.values())
    .map((stat) => ({
      ...stat,
      accuracy: stat.attempted > 0 ? Math.round(((stat.correct + stat.partial * 0.5) / stat.attempted) * 100) : 0,
    }))
    .sort((a, b) => a.subject.localeCompare(b.subject) || a.chapter.localeCompare(b.chapter));
}

export function evaluateTest(
  activeTest: ActiveTestState,
  questionMap: Record<string, Question>,
  overrideScheme?: MarkingScheme
): TestResult {
  const scheme = overrideScheme ?? activeTest.markingScheme;
  const questionResults: EvaluatedQuestionResult[] = [];

  for (const qId of activeTest.questionIds) {
    const question = questionMap[qId];
    if (!question) continue;
    questionResults.push(evaluateSingleQuestion(question, activeTest.answers[qId], scheme));
  }

  const attempted = questionResults.filter((r) => r.status !== 'unattempted').length;
  const correct = questionResults.filter((r) => r.status === 'correct').length;
  const incorrect = questionResults.filter((r) => r.status === 'incorrect').length;
  const partial = questionResults.filter((r) => r.status === 'partial').length;
  const unattempted = questionResults.filter((r) => r.status === 'unattempted').length;
  const totalMarks = questionResults.reduce((acc, r) => acc + r.marksAwarded, 0);
  const maxMarks = questionResults.reduce((acc, r) => acc + r.maxMarks, 0);
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

  return {
    resultId: createResultId(),
    testId: activeTest.testId,
    title: activeTest.title,
    mode: activeTest.mode,
    submittedAt: new Date().toISOString(),
    durationSeconds: activeTest.durationSeconds,
    timeTakenSeconds: Math.max(0, activeTest.durationSeconds - activeTest.remainingSeconds),
    markingScheme: scheme,
    totalQuestions: questionResults.length,
    attempted,
    correct,
    incorrect,
    partial,
    unattempted,
    totalMarks,
    maxMarks,
    accuracy,
    questionResults,
    chapterBreakdown: buildChapterBreakdown(questionResults),
  };
}

export function getDistinctMeta(questions: Question[]) {
  const chaptersBySubject: Record<'Chemistry' | 'Maths', string[]> = {
    Chemistry: [],
    Maths: [],
  };
  const datesSet = new Set<string>();
  const sessionsSet = new Set<string>();
  const yearsSet = new Set<number>();

  for (const q of questions) {
    if (!chaptersBySubject[q.subject].includes(q.chapter)) {
      chaptersBySubject[q.subject].push(q.chapter);
    }
    if (q.date) datesSet.add(q.date);
    if (q.session) sessionsSet.add(q.session);
    yearsSet.add(q.year);
  }

  chaptersBySubject.Chemistry.sort();
  chaptersBySubject.Maths.sort();

  return {
    chaptersBySubject,
    allChapters: [...chaptersBySubject.Chemistry, ...chaptersBySubject.Maths],
    dates: Array.from(datesSet).sort().reverse(),
    sessions: Array.from(sessionsSet).sort(),
    years: Array.from(new Set([...YEARS_RANGE, ...Array.from(yearsSet)])).sort((a, b) => b - a),
  };
}
