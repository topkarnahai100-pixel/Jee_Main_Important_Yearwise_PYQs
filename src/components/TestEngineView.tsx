import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  Grid2x2,
  X,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { ActiveTestState, OptionId, Question, QuestionAttemptStatus, UserAnswer } from '../types';
import { MathText } from './MathText';
import { PdfQuestionCrop } from './PdfQuestionCrop';
import { QuestionMeta } from './QuestionMeta';
import {
  formatDuration,
  formatQuestionType,
  getQuestionAttemptStatus,
  isAnswerFilled,
} from '../utils/testEngine';

interface TestEngineViewProps {
  activeTest: ActiveTestState;
  questionMap: Record<string, Question>;
  bookmarks: string[];
  onToggleBookmark: (questionId: string) => void;
  onUpdateTest: (updater: (prev: ActiveTestState) => ActiveTestState) => void;
  onSubmitTest: () => void;
  onExitToDashboard: () => void;
}

const STATUS_STYLE: Record<QuestionAttemptStatus, { cell: string; label: string }> = {
  answered: {
    cell: 'bg-[#047857] text-white border-[#047857]',
    label: 'Answered',
  },
  unanswered: {
    cell: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]',
    label: 'Unanswered',
  },
  marked: {
    cell: 'bg-[#6D28D9] text-white border-[#6D28D9]',
    label: 'Marked for Review',
  },
  'answered-marked': {
    cell: 'bg-[#6D28D9] text-white border-[#6D28D9] ring-2 ring-inset ring-[#34D399]',
    label: 'Answered & Marked',
  },
  'not-visited': {
    cell: 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1]',
    label: 'Not Visited',
  },
};

export const TestEngineView: React.FC<TestEngineViewProps> = ({
  activeTest,
  questionMap,
  bookmarks,
  onToggleBookmark,
  onUpdateTest,
  onSubmitTest,
  onExitToDashboard,
}) => {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [displayMode, setDisplayMode] = useState<'crop' | 'text'>('crop');

  const currentId = activeTest.questionIds[activeTest.currentIndex];
  const currentQuestion = currentId ? questionMap[currentId] : undefined;

  useEffect(() => {
    setDisplayMode('crop');
  }, [currentId]);

  // Tick countdown timer every second and auto-submit on expiry
  useEffect(() => {
    if (activeTest.remainingSeconds <= 0) {
      onSubmitTest();
      return;
    }
    const timer = window.setInterval(() => {
      onUpdateTest((prev) => ({
        ...prev,
        remainingSeconds: Math.max(0, prev.remainingSeconds - 1),
      }));
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTest.testId, activeTest.remainingSeconds <= 0]);

  if (!currentQuestion) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-semibold text-[#0F172A]">Question set unavailable</h2>
        <p className="text-sm text-[#526071]">
          The questions referenced by this saved test are no longer present in the active question bank.
        </p>
        <button
          type="button"
          onClick={onExitToDashboard}
          className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF]"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const currentAnswer = activeTest.answers[currentQuestion.id];
  const isMarked = activeTest.markedIds.includes(currentQuestion.id);
  const isBookmarked = bookmarks.includes(currentQuestion.id);
  const totalCount = activeTest.questionIds.length;

  const counts = activeTest.questionIds.reduce(
    (acc, qId) => {
      const st = getQuestionAttemptStatus(qId, activeTest);
      acc[st] += 1;
      return acc;
    },
    {
      answered: 0,
      unanswered: 0,
      marked: 0,
      'answered-marked': 0,
      'not-visited': 0,
    } as Record<QuestionAttemptStatus, number>
  );

  const goToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(totalCount - 1, index));
    const targetId = activeTest.questionIds[clamped];
    onUpdateTest((prev) => ({
      ...prev,
      currentIndex: clamped,
      visitedIds: prev.visitedIds.includes(targetId) ? prev.visitedIds : [...prev.visitedIds, targetId],
    }));
    setPaletteOpen(false);
  };

  const setAnswer = (answer: UserAnswer) => {
    onUpdateTest((prev) => ({
      ...prev,
      answers: {
        ...prev.answers,
        [currentQuestion.id]: answer,
      },
      visitedIds: prev.visitedIds.includes(currentQuestion.id)
        ? prev.visitedIds
        : [...prev.visitedIds, currentQuestion.id],
    }));
  };

  const handleSingleChange = (option: OptionId) => {
    setAnswer({ kind: 'single', option });
  };

  const handleMultipleToggle = (option: OptionId) => {
    const existing =
      currentAnswer?.kind === 'multiple' ? currentAnswer.options : [];
    const next = existing.includes(option)
      ? existing.filter((id) => id !== option)
      : [...existing, option].sort();
    setAnswer({ kind: 'multiple', options: next });
  };

  const handleNumericalChange = (value: string) => {
    // Allow digits, optional leading minus, and single decimal point
    if (/^-?\d*\.?\d*$/.test(value)) {
      setAnswer({ kind: 'numerical', value });
    }
  };

  const handleClearResponse = () => {
    onUpdateTest((prev) => {
      const nextAnswers = { ...prev.answers };
      delete nextAnswers[currentQuestion.id];
      return {
        ...prev,
        answers: nextAnswers,
      };
    });
  };

  const handleToggleMarkForReview = () => {
    onUpdateTest((prev) => {
      const already = prev.markedIds.includes(currentQuestion.id);
      return {
        ...prev,
        markedIds: already
          ? prev.markedIds.filter((id) => id !== currentQuestion.id)
          : [...prev.markedIds, currentQuestion.id],
      };
    });
  };

  const isLowTime = activeTest.remainingSeconds <= 300;
  const isCriticalTime = activeTest.remainingSeconds <= 60;

  const marksHint =
    currentQuestion.type === 'single'
      ? `+${activeTest.markingScheme.singleCorrect} / ${activeTest.markingScheme.singleIncorrect}`
      : currentQuestion.type === 'multiple'
      ? `+${activeTest.markingScheme.multipleCorrect} / ${activeTest.markingScheme.multipleIncorrect}`
      : `+${activeTest.markingScheme.numericalCorrect} / ${activeTest.markingScheme.numericalIncorrect}`;

  const renderPaletteContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">Question Palette</h3>
          <p className="text-xs text-[#526071] tabular-nums">
            {counts.answered + counts['answered-marked']} of {totalCount} answered
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPaletteOpen(false)}
          aria-label="Close palette"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#526071] hover:bg-[#F1F5F9] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-b border-[#E2E6EC] px-4 py-3 text-xs text-[#334155]">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-[#047857] text-[10px] font-mono font-semibold text-white tabular-nums">
            {counts.answered}
          </span>
          <span>Answered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded border border-[#F59E0B] bg-[#FEF3C7] text-[10px] font-mono font-semibold text-[#92400E] tabular-nums">
            {counts.unanswered}
          </span>
          <span>Unanswered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-[#6D28D9] text-[10px] font-mono font-semibold text-white tabular-nums">
            {counts.marked}
          </span>
          <span>Marked</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-[#6D28D9] text-[10px] font-mono font-semibold text-white ring-2 ring-inset ring-[#34D399] tabular-nums">
            {counts['answered-marked']}
          </span>
          <span>Ans &amp; Marked</span>
        </div>
        <div className="flex items-center gap-2 col-span-2">
          <span className="flex h-5 w-5 items-center justify-center rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[10px] font-mono font-semibold text-[#475569] tabular-nums">
            {counts['not-visited']}
          </span>
          <span>Not Visited</span>
        </div>
      </div>

      <div className="thin-scroll flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-5 gap-2">
          {activeTest.questionIds.map((qId, idx) => {
            const st = getQuestionAttemptStatus(qId, activeTest);
            const isCurrent = idx === activeTest.currentIndex;
            return (
              <button
                key={qId}
                type="button"
                onClick={() => goToIndex(idx)}
                aria-label={`Question ${idx + 1}: ${STATUS_STYLE[st].label}${isCurrent ? ' (current)' : ''}`}
                aria-current={isCurrent ? 'true' : undefined}
                className={`relative flex h-11 min-w-[44px] items-center justify-center rounded-lg border text-sm font-mono font-medium tabular-nums transition-transform active:scale-95 ${
                  STATUS_STYLE[st].cell
                } ${isCurrent ? 'ring-2 ring-[#1D4ED8] ring-offset-2' : 'hover:opacity-90'}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#E2E6EC] p-4 space-y-2">
        <button
          type="button"
          onClick={() => {
            setPaletteOpen(false);
            setConfirmSubmitOpen(true);
          }}
          className="w-full min-h-[44px] rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
        >
          Submit Test
        </button>
        <button
          type="button"
          onClick={onExitToDashboard}
          className="w-full min-h-[40px] rounded-lg border border-[#E2E6EC] bg-white px-4 py-2 text-xs font-medium text-[#526071] hover:text-[#0F172A] transition-colors"
        >
          Save &amp; exit for later
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F9]">
      {/* Compact Sticky CBT Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#E2E6EC] bg-white px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onExitToDashboard}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            title="Save progress & exit"
            aria-label="Save progress and exit test"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[#0F172A] sm:text-base">
              {activeTest.title}
            </h1>
            <p className="hidden text-xs text-[#526071] sm:block tabular-nums">
              Question {activeTest.currentIndex + 1} of {totalCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums sm:text-sm ${
              isCriticalTime
                ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
                : isLowTime
                ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
                : 'border-[#E2E6EC] bg-[#F8FAFC] text-[#0F172A]'
            }`}
            aria-live="polite"
            aria-label="Time remaining"
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>{formatDuration(activeTest.remainingSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2E6EC] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] lg:hidden whitespace-nowrap shrink-0"
          >
            <Grid2x2 className="h-4 w-4" />
            <span>Palette</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="hidden min-h-[38px] items-center rounded-lg bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF] sm:inline-flex whitespace-nowrap shrink-0 transition-colors"
          >
            Submit Test
          </button>
        </div>
      </header>

      {/* Main Split CBT Area */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-0 lg:gap-6 lg:px-6 lg:py-6">
        {/* Question Card Stage */}
        <main className="flex min-w-0 flex-1 flex-col pb-28 lg:pb-6">
          <div className="flex flex-1 flex-col border-b border-[#E2E6EC] bg-white lg:rounded-2xl lg:border">
            {/* Question Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] px-4 py-3.5 sm:px-6">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                    Question {activeTest.currentIndex + 1} / {totalCount}
                  </span>
                  <span aria-hidden="true" className="text-[#CBD5E1]">
                    ·
                  </span>
                  <span className="text-xs font-medium text-[#334155]">
                    {formatQuestionType(currentQuestion.type)}
                  </span>
                  <span aria-hidden="true" className="text-[#CBD5E1]">
                    ·
                  </span>
                  <span className="font-mono text-xs text-[#526071] tabular-nums">
                    Marks: {marksHint}
                  </span>
                </div>
                <QuestionMeta question={currentQuestion} showDifficulty />
              </div>

              <button
                type="button"
                onClick={() => onToggleBookmark(currentQuestion.id)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isBookmarked
                    ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-[#E2E6EC] bg-white text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-[#1D4ED8]' : ''}`} />
                <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>
            </div>

            {/* Question Body & Answer Inputs */}
            <div className="flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
              {currentQuestion.source && (currentQuestion.source.cropBox || currentQuestion.source.cropBoxes?.length) && currentQuestion.prompt && (
                <div className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
                  <button
                    type="button"
                    onClick={() => setDisplayMode('crop')}
                    className={`min-h-[30px] rounded-md px-3 text-xs font-medium transition-colors ${
                      displayMode === 'crop'
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-[#526071] hover:text-[#0F172A]'
                    }`}
                  >
                    Original PDF Crop
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayMode('text')}
                    className={`min-h-[30px] rounded-md px-3 text-xs font-medium transition-colors ${
                      displayMode === 'text'
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-[#526071] hover:text-[#0F172A]'
                    }`}
                  >
                    Transcribed Text
                  </button>
                </div>
              )}

              {currentQuestion.source && (currentQuestion.source.cropBox || currentQuestion.source.cropBoxes?.length) && (displayMode === 'crop' || !currentQuestion.prompt) ? (
                <PdfQuestionCrop
                  source={currentQuestion.source}
                  alt={`Question ${activeTest.currentIndex + 1} cropped panel`}
                />
              ) : (
                <div className="max-w-3xl text-[15px] text-[#0F172A] sm:text-base">
                  <MathText content={currentQuestion.prompt} />
                </div>
              )}

              {currentQuestion.needsReview && currentQuestion.reviewNote && (
                <p className="text-xs text-[#92400E]">
                  Note: {currentQuestion.reviewNote}
                </p>
              )}

              {/* Single-Correct Radio Buttons (uses A-D buttons if options are inside the PDF crop) */}
              {currentQuestion.type === 'single' && (
                <fieldset className="max-w-2xl space-y-2.5">
                  <legend className="mb-2 text-xs font-medium text-[#526071]">
                    Select one correct option
                  </legend>
                  {(currentQuestion.options && currentQuestion.options.length > 0 && !(currentQuestion.source && displayMode === 'crop')
                    ? currentQuestion.options
                    : (['A', 'B', 'C', 'D'] as OptionId[]).map((id) => ({ id, text: '' }))
                  ).length > 0 &&
                    (currentQuestion.source && (currentQuestion.source.cropBox || currentQuestion.source.cropBoxes?.length) && (displayMode === 'crop' || !currentQuestion.options?.length) ? (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {(['A', 'B', 'C', 'D'] as OptionId[]).map((optId) => {
                          const checked =
                            currentAnswer?.kind === 'single' && currentAnswer.option === optId;
                          return (
                            <label
                              key={optId}
                              className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-mono text-sm font-semibold transition-colors ${
                                checked
                                  ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                                  : 'border-[#E2E6EC] bg-white text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F8FAFC]'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`q-${currentQuestion.id}`}
                                checked={checked}
                                onChange={() => handleSingleChange(optId)}
                                className="sr-only"
                              />
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                                  checked ? 'border-[#1D4ED8]' : 'border-[#94A3B8]'
                                }`}
                              >
                                {checked && <span className="h-2 w-2 rounded-full bg-[#1D4ED8]" />}
                              </span>
                              <span>Option {optId}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      (currentQuestion.options ?? []).map((opt) => {
                        const checked =
                          currentAnswer?.kind === 'single' && currentAnswer.option === opt.id;
                        return (
                          <label
                            key={opt.id}
                            className={`flex min-h-[52px] cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 transition-colors ${
                              checked
                                ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                                : 'border-[#E2E6EC] bg-white hover:border-[#94A3B8] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q-${currentQuestion.id}`}
                              checked={checked}
                              onChange={() => handleSingleChange(opt.id)}
                              className="sr-only"
                            />
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                                checked ? 'border-[#1D4ED8]' : 'border-[#94A3B8]'
                              }`}
                            >
                              {checked && <span className="h-2.5 w-2.5 rounded-full bg-[#1D4ED8]" />}
                            </span>
                            <span className="font-mono text-xs font-semibold text-[#526071] w-5 shrink-0">
                              {opt.id}.
                            </span>
                            <div className="min-w-0 flex-1 text-sm text-[#0F172A] sm:text-[15px]">
                              <MathText content={opt.text} />
                            </div>
                          </label>
                        );
                      })
                    ))}
                </fieldset>
              )}

              {/* Multiple-Correct Checkboxes (uses A-D buttons if options are inside the PDF crop) */}
              {currentQuestion.type === 'multiple' && (
                <fieldset className="max-w-2xl space-y-2.5">
                  <legend className="mb-2 text-xs font-medium text-[#526071]">
                    Select one or more correct options
                  </legend>
                  {currentQuestion.source && (currentQuestion.source.cropBox || currentQuestion.source.cropBoxes?.length) && (displayMode === 'crop' || !currentQuestion.options?.length) ? (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {(['A', 'B', 'C', 'D'] as OptionId[]).map((optId) => {
                        const checked =
                          currentAnswer?.kind === 'multiple' &&
                          currentAnswer.options.includes(optId);
                        return (
                          <label
                            key={optId}
                            className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-mono text-sm font-semibold transition-colors ${
                              checked
                                ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                                : 'border-[#E2E6EC] bg-white text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleMultipleToggle(optId)}
                              className="sr-only"
                            />
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 ${
                                checked
                                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                  : 'border-[#94A3B8] bg-white'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span>Option {optId}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    (currentQuestion.options ?? []).map((opt) => {
                      const checked =
                        currentAnswer?.kind === 'multiple' &&
                        currentAnswer.options.includes(opt.id);
                      return (
                        <label
                          key={opt.id}
                          className={`flex min-h-[52px] cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 transition-colors ${
                            checked
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                              : 'border-[#E2E6EC] bg-white hover:border-[#94A3B8] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleMultipleToggle(opt.id)}
                            className="sr-only"
                          />
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                              checked
                                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                : 'border-[#94A3B8] bg-white'
                            }`}
                          >
                            {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#526071] w-5 shrink-0">
                            {opt.id}.
                          </span>
                          <div className="min-w-0 flex-1 text-sm text-[#0F172A] sm:text-[15px]">
                            <MathText content={opt.text} />
                          </div>
                        </label>
                      );
                    })
                  )}
                </fieldset>
              )}

              {/* Numerical Input */}
              {currentQuestion.type === 'numerical' && (
                <div className="max-w-sm space-y-2">
                  <label
                    htmlFor="numerical-input"
                    className="block text-xs font-medium text-[#526071]"
                  >
                    Enter your numerical answer (integer or decimal)
                  </label>
                  <input
                    id="numerical-input"
                    type="text"
                    inputMode="decimal"
                    value={currentAnswer?.kind === 'numerical' ? currentAnswer.value : ''}
                    onChange={(e) => handleNumericalChange(e.target.value)}
                    placeholder="e.g. 4.5 or -3"
                    className="w-full min-h-[52px] rounded-xl border border-[#CBD5E1] bg-white px-4 font-mono text-lg tabular-nums text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                  <p className="text-xs text-[#64748B]">
                    Response saves automatically as you type. Tolerance: ±
                    {currentQuestion.numericalTolerance ?? 0.01}
                  </p>
                </div>
              )}
            </div>

            {/* Desktop Action Footer inside card */}
            <div className="hidden flex-wrap items-center justify-between gap-3 border-t border-[#E2E6EC] bg-[#F8FAFC] px-6 py-3.5 lg:flex lg:rounded-b-2xl">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMarkForReview}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isMarked
                      ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#6D28D9] hover:text-[#6D28D9]'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{isMarked ? 'Unmark Review' : 'Mark for Review'}</span>
                </button>
                <button
                  type="button"
                  disabled={!isAnswerFilled(currentAnswer)}
                  onClick={handleClearResponse}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Clear Response</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeTest.currentIndex === 0}
                  onClick={() => goToIndex(activeTest.currentIndex - 1)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>
                {activeTest.currentIndex < totalCount - 1 ? (
                  <button
                    type="button"
                    onClick={() => goToIndex(activeTest.currentIndex + 1)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmitOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[#047857] px-5 py-2 text-sm font-semibold text-white hover:bg-[#065F46] whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>Submit Test</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>

        {/* Desktop Right Question Palette Sidebar */}
        <aside className="hidden w-80 shrink-0 lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6.5rem)] overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white">
            {renderPaletteContent()}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Test Controls */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E2E6EC] bg-white/95 px-3 py-2.5 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-4 gap-2">
          <button
            type="button"
            disabled={activeTest.currentIndex === 0}
            onClick={() => goToIndex(activeTest.currentIndex - 1)}
            className="flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-[#E2E6EC] bg-white text-[11px] font-medium text-[#0F172A] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={handleToggleMarkForReview}
            className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border text-[11px] font-medium ${
              isMarked
                ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                : 'border-[#E2E6EC] bg-white text-[#475569]'
            }`}
          >
            <Flag className="h-4 w-4" />
            <span>{isMarked ? 'Marked' : 'Review'}</span>
          </button>
          <button
            type="button"
            disabled={!isAnswerFilled(currentAnswer)}
            onClick={handleClearResponse}
            className="flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-[#E2E6EC] bg-white text-[11px] font-medium text-[#475569] disabled:opacity-40"
          >
            <Eraser className="h-4 w-4" />
            <span>Clear</span>
          </button>
          {activeTest.currentIndex < totalCount - 1 ? (
            <button
              type="button"
              onClick={() => goToIndex(activeTest.currentIndex + 1)}
              className="flex min-h-[44px] flex-col items-center justify-center rounded-lg bg-[#1D4ED8] text-[11px] font-semibold text-white"
            >
              <ChevronRight className="h-4 w-4" />
              <span>Next</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="flex min-h-[44px] flex-col items-center justify-center rounded-lg bg-[#047857] text-[11px] font-semibold text-white"
            >
              <Check className="h-4 w-4" />
              <span>Submit</span>
            </button>
          )}
        </div>
      </footer>

      {/* Mobile Palette Drawer */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Question palette drawer"
        >
          <div className="h-full w-full max-w-xs bg-white shadow-2xl">
            {renderPaletteContent()}
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2E6EC] bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 id="submit-confirm-title" className="text-lg font-semibold text-[#0F172A]">
                  Submit test now?
                </h2>
                <p className="mt-1 text-sm text-[#526071]">
                  Time remaining: <span className="font-mono font-semibold text-[#0F172A] tabular-nums">{formatDuration(activeTest.remainingSeconds)}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-sm">
              <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3">
                <div className="text-xs text-[#526071]">Answered</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[#047857] tabular-nums">
                  {counts.answered + counts['answered-marked']}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3">
                <div className="text-xs text-[#526071]">Unanswered</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[#92400E] tabular-nums">
                  {counts.unanswered + counts['not-visited']}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3">
                <div className="text-xs text-[#526071]">Marked for review</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[#6D28D9] tabular-nums">
                  {counts.marked + counts['answered-marked']}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3">
                <div className="text-xs text-[#526071]">Not visited</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[#475569] tabular-nums">
                  {counts['not-visited']}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="min-h-[42px] rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  onSubmitTest();
                }}
                className="min-h-[42px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
