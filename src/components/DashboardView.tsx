import React from 'react';
import {
  ArrowRight,
  Bookmark,
  Clock,
  Database,
  FileCheck2,
  Layers,
  Play,
  SlidersHorizontal,
  TriangleAlert,
} from 'lucide-react';
import { ActiveTestState, Question, TestResult, ViewId } from '../types';
import { formatDateTimeShort, formatDuration, isAnswerFilled } from '../utils/testEngine';

interface DashboardViewProps {
  questions: Question[];
  isUsingCustom: boolean;
  bookmarks: string[];
  mistakesCount: number;
  results: TestResult[];
  activeTest: ActiveTestState | null;
  onNavigate: (view: ViewId) => void;
  onOpenResult: (resultId: string) => void;
  onResumeTest: () => void;
  onStartMistakesTest: () => void;
  onOpenJsonModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  questions,
  isUsingCustom,
  bookmarks,
  mistakesCount,
  results,
  activeTest,
  onNavigate,
  onOpenResult,
  onResumeTest,
  onStartMistakesTest,
  onOpenJsonModal,
}) => {
  const chemCount = questions.filter((q) => q.subject === 'Chemistry').length;
  const mathCount = questions.filter((q) => q.subject === 'Maths').length;

  const totalAttempted = results.reduce((sum, r) => sum + r.attempted, 0);
  const totalCorrect = results.reduce((sum, r) => sum + r.correct, 0);
  const overallAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

  const subjectPerf = (['Chemistry', 'Maths'] as const).map((subj) => {
    let attempted = 0;
    let correct = 0;
    let marks = 0;
    let maxMarks = 0;
    for (const r of results) {
      for (const qr of r.questionResults) {
        if (qr.subject !== subj) continue;
        maxMarks += qr.maxMarks;
        marks += qr.marksAwarded;
        if (qr.status !== 'unattempted') {
          attempted += 1;
          if (qr.status === 'correct') correct += 1;
        }
      }
    }
    return {
      subject: subj,
      attempted,
      correct,
      marks,
      maxMarks,
      accuracy: attempted > 0 ? Math.round((correct / attempted) * 100) : 0,
    };
  });

  const activeAnsweredCount = activeTest
    ? activeTest.questionIds.filter((id) => isAnswerFilled(activeTest.answers[id])).length
    : 0;

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            JEE Main Practice Dashboard
          </h1>
          <p className="max-w-2xl text-sm text-[#526071]">
            {isUsingCustom
              ? `Active question bank: ${questions.length} questions (${chemCount > 0 ? `${chemCount} Chemistry · ` : ''}${mathCount} Maths)${questions.some((q) => q.source?.cropVerified) ? ' with individual PDF crops enabled' : ''}. All progress stays locally in your browser.`
              : `Currently loaded with clearly labelled demo questions (${chemCount} Chemistry · ${mathCount} Maths, 2020–2026). Import your real PYQ JSON dataset anytime.`}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenJsonModal}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 transition-colors"
        >
          <Database className="h-4 w-4 text-[#475569]" />
          <span>Manage JSON Data</span>
        </button>
      </div>

      {/* Resume Active Test Banner */}
      {activeTest && (
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#1E40AF]">
              <span>In-progress test saved</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(activeTest.remainingSeconds)} left
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {activeAnsweredCount}/{activeTest.questionIds.length} answered
              </span>
            </div>
            <h2 className="text-lg font-semibold text-[#0F172A]">{activeTest.title}</h2>
          </div>
          <button
            type="button"
            onClick={onResumeTest}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="h-4 w-4 fill-white" />
            <span>Resume Test</span>
          </button>
        </section>
      )}

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4 sm:p-5">
          <div className="text-xs font-medium text-[#526071]">Question Pool</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
            {questions.length}
          </div>
          <div className="mt-1 text-xs text-[#64748B] tabular-nums">
            {chemCount} Chem · {mathCount} Maths
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4 sm:p-5">
          <div className="text-xs font-medium text-[#526071]">Tests Submitted</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
            {results.length}
          </div>
          <div className="mt-1 text-xs text-[#64748B] tabular-nums">
            {totalAttempted} questions attempted
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4 sm:p-5">
          <div className="text-xs font-medium text-[#526071]">Overall Accuracy</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
            {results.length > 0 ? `${overallAccuracy}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-[#64748B] tabular-nums">
            {results.length > 0 ? `${totalCorrect} correct responses` : 'Take a test to track'}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4 sm:p-5">
          <div className="text-xs font-medium text-[#526071]">Saved for Review</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
            {bookmarks.length + mistakesCount}
          </div>
          <div className="mt-1 text-xs text-[#64748B] tabular-nums">
            {bookmarks.length} bookmarked · {mistakesCount} mistakes
          </div>
        </div>
      </section>

      {/* Main 2-Column Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Practice Workflows & Subject Accuracy */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[#0F172A]">Start Practicing</h2>
            <p className="mt-1 text-xs text-[#526071]">
              Jump into a timed mock exam or build a focused drill from any chapter and year.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onNavigate('custom')}
                className="group flex min-h-[84px] flex-col items-start justify-between rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 text-left hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/60 transition-colors"
              >
                <div className="flex w-full items-center justify-between">
                  <SlidersHorizontal className="h-4 w-4 text-[#1D4ED8]" />
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1D4ED8]" />
                </div>
                <div className="mt-3">
                  <div className="text-sm font-semibold text-[#0F172A]">Create Custom Test</div>
                  <div className="text-xs text-[#526071]">Pick chapters, years, types &amp; timer</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('full')}
                className="group flex min-h-[84px] flex-col items-start justify-between rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 text-left hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/60 transition-colors"
              >
                <div className="flex w-full items-center justify-between">
                  <FileCheck2 className="h-4 w-4 text-[#1D4ED8]" />
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1D4ED8]" />
                </div>
                <div className="mt-3">
                  <div className="text-sm font-semibold text-[#0F172A]">Full Syllabus Tests</div>
                  <div className="text-xs text-[#526071]">Mixed Chemistry &amp; Maths mocks</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('chapters')}
                className="group flex min-h-[84px] flex-col items-start justify-between rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 text-left hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/60 transition-colors"
              >
                <div className="flex w-full items-center justify-between">
                  <Layers className="h-4 w-4 text-[#0F766E]" />
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1D4ED8]" />
                </div>
                <div className="mt-3">
                  <div className="text-sm font-semibold text-[#0F172A]">Chapter-wise Practice</div>
                  <div className="text-xs text-[#526071]">Target weak topics systematically</div>
                </div>
              </button>

              <button
                type="button"
                onClick={mistakesCount > 0 ? onStartMistakesTest : () => onNavigate('bookmarks')}
                className="group flex min-h-[84px] flex-col items-start justify-between rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 text-left hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/60 transition-colors"
              >
                <div className="flex w-full items-center justify-between">
                  {mistakesCount > 0 ? (
                    <TriangleAlert className="h-4 w-4 text-[#B45309]" />
                  ) : (
                    <Bookmark className="h-4 w-4 text-[#3730A3]" />
                  )}
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1D4ED8]" />
                </div>
                <div className="mt-3">
                  <div className="text-sm font-semibold text-[#0F172A]">
                    {mistakesCount > 0 ? `Retry ${mistakesCount} Mistakes` : 'Bookmarked Questions'}
                  </div>
                  <div className="text-xs text-[#526071]">
                    {mistakesCount > 0
                      ? 'Re-attempt questions missed in prior tests'
                      : `${bookmarks.length} saved for quick revision`}
                  </div>
                </div>
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[#0F172A]">Subject Accuracy</h2>
            <div className="mt-4 space-y-4">
              {subjectPerf.map((s) => (
                <div key={s.subject} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span
                      className={`font-medium ${
                        s.subject === 'Chemistry' ? 'text-[#0F766E]' : 'text-[#3730A3]'
                      }`}
                    >
                      {s.subject}
                    </span>
                    <span className="font-mono text-xs text-[#526071] tabular-nums">
                      {s.attempted > 0
                        ? `${s.accuracy}% · ${s.correct}/${s.attempted} correct · ${s.marks}/${s.maxMarks} marks`
                        : 'No attempts yet'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        s.subject === 'Chemistry' ? 'bg-[#0F766E]' : 'bg-[#3730A3]'
                      }`}
                      style={{ width: `${s.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Recent Results */}
        <section className="flex flex-col rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0F172A]">Recent Test Results</h2>
            {results.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('results')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
              >
                View all
              </button>
            )}
          </div>

          {results.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-[#334155]">No tests submitted yet</p>
              <p className="mt-1 max-w-xs text-xs text-[#64748B]">
                Complete a chapter test, year-wise paper, or custom mock to unlock score reports and chapter accuracy analysis.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('custom')}
                className="mt-4 min-h-[40px] rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
              >
                Build First Test
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#F1F5F9]">
              {results.slice(0, 6).map((res) => (
                <button
                  key={res.resultId}
                  type="button"
                  onClick={() => onOpenResult(res.resultId)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[#0F172A]">{res.title}</div>
                    <div className="mt-0.5 text-xs text-[#526071] tabular-nums">
                      {formatDateTimeShort(res.submittedAt)} · {res.accuracy}% acc
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                      {res.totalMarks}/{res.maxMarks}
                    </div>
                    <div className="text-[11px] text-[#64748B]">marks</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
