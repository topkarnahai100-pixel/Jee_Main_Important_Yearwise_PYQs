import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  MinusCircle,
  Settings2,
  Trash2,
  XCircle,
} from 'lucide-react';
import { MarkingScheme, PersistedData, Question, TestResult } from '../types';
import {
  buildChapterBreakdown,
  evaluateSingleQuestion,
  formatDateTimeShort,
  formatDuration,
  formatNumericalAnswer,
} from '../utils/testEngine';
import { exportUserDataJson } from '../utils/storage';
import { MathText } from './MathText';
import { PdfQuestionCrop } from './PdfQuestionCrop';
import { QuestionMeta } from './QuestionMeta';
import { MarkingSchemeEditor } from './MarkingSchemeEditor';

interface ResultsViewProps {
  results: TestResult[];
  selectedResultId: string | null;
  onSelectResult: (id: string) => void;
  onDeleteResult: (id: string) => void;
  onUpdateResultScheme: (resultId: string, nextResult: TestResult) => void;
  questionMap: Record<string, Question>;
  bookmarks: string[];
  onToggleBookmark: (questionId: string) => void;
  persistedData: PersistedData;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  results,
  selectedResultId,
  onSelectResult,
  onDeleteResult,
  onUpdateResultScheme,
  questionMap,
  bookmarks,
  onToggleBookmark,
  persistedData,
}) => {
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'incorrect' | 'unattempted'>('all');
  const [showSchemeRecalc, setShowSchemeRecalc] = useState(false);

  const activeResult = useMemo(() => {
    if (results.length === 0) return null;
    return results.find((r) => r.resultId === selectedResultId) ?? results[0];
  }, [results, selectedResultId]);

  const handleExportBackup = () => {
    const json = exportUserDataJson(persistedData);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jee-pyq-lab-results-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRecalculate = (nextScheme: MarkingScheme) => {
    if (!activeResult) return;
    const recalculatedItems = activeResult.questionResults.map((qr) => {
      const q = questionMap[qr.questionId];
      if (!q) return qr;
      return evaluateSingleQuestion(q, qr.userAnswer, nextScheme);
    });
    const attempted = recalculatedItems.filter((r) => r.status !== 'unattempted').length;
    const correct = recalculatedItems.filter((r) => r.status === 'correct').length;
    const incorrect = recalculatedItems.filter((r) => r.status === 'incorrect').length;
    const partial = recalculatedItems.filter((r) => r.status === 'partial').length;
    const unattempted = recalculatedItems.filter((r) => r.status === 'unattempted').length;
    const totalMarks = recalculatedItems.reduce((sum, r) => sum + r.marksAwarded, 0);
    const maxMarks = recalculatedItems.reduce((sum, r) => sum + r.maxMarks, 0);
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

    onUpdateResultScheme(activeResult.resultId, {
      ...activeResult,
      markingScheme: nextScheme,
      questionResults: recalculatedItems,
      attempted,
      correct,
      incorrect,
      partial,
      unattempted,
      totalMarks,
      maxMarks,
      accuracy,
      chapterBreakdown: buildChapterBreakdown(recalculatedItems),
    });
  };

  if (results.length === 0 || !activeResult) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            My Results and Analysis
          </h1>
          <p className="text-sm text-[#526071]">
            Complete any test to view score breakdowns, chapter-wise accuracy charts, and full answer reviews.
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E6EC] bg-white px-6 py-16 text-center space-y-2">
          <h2 className="text-base font-semibold text-[#0F172A]">No submitted test reports yet</h2>
          <p className="mx-auto max-w-sm text-sm text-[#526071]">
            Your test scores, timing, and chapter-wise performance reports are saved automatically in browser localStorage.
          </p>
        </div>
      </div>
    );
  }

  const filteredReview = activeResult.questionResults.filter((qr) => {
    if (reviewFilter === 'all') return true;
    if (reviewFilter === 'incorrect') return qr.status === 'incorrect' || qr.status === 'partial';
    return qr.status === reviewFilter;
  });

  const chartData = activeResult.chapterBreakdown.map((ch) => ({
    name: ch.chapter.length > 18 ? `${ch.chapter.slice(0, 17)}…` : ch.chapter,
    fullName: ch.chapter,
    subject: ch.subject,
    accuracy: ch.accuracy,
    marks: ch.marks,
    maxMarks: ch.maxMarks,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            My Results and Analysis
          </h1>
          <p className="text-sm text-[#526071] tabular-nums">
            {results.length} saved {results.length === 1 ? 'attempt' : 'attempts'} in localStorage
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportBackup}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 text-[#475569]" />
          <span>Export Results JSON</span>
        </button>
      </div>

      {/* Attempt Selector Strip */}
      <section className="rounded-2xl border border-[#E2E6EC] bg-white p-3 sm:p-4">
        <div className="thin-scroll flex gap-2 overflow-x-auto pb-1">
          {results.map((res) => {
            const active = res.resultId === activeResult.resultId;
            return (
              <button
                key={res.resultId}
                type="button"
                onClick={() => {
                  onSelectResult(res.resultId);
                  setReviewFilter('all');
                }}
                className={`min-w-[200px] shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                    : 'border-[#E2E6EC] bg-[#F8FAFC] hover:border-[#94A3B8]'
                }`}
              >
                <div className="truncate text-xs font-semibold text-[#0F172A]">{res.title}</div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#526071] font-mono tabular-nums">
                  <span>{res.totalMarks}/{res.maxMarks}</span>
                  <span>{res.accuracy}% acc</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Report Summary */}
      <section className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#0F172A]">{activeResult.title}</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#526071] tabular-nums">
              <span>{formatDateTimeShort(activeResult.submittedAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(activeResult.timeTakenSeconds)} taken
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">
                Single +{activeResult.markingScheme.singleCorrect}/{activeResult.markingScheme.singleIncorrect}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSchemeRecalc((prev) => !prev)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span>{showSchemeRecalc ? 'Hide re-score' : 'Change marking scheme'}</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteResult(activeResult.resultId)}
              title="Delete this attempt"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#E2E6EC] bg-white px-2.5 text-xs text-[#64748B] hover:border-[#FCA5A5] hover:text-[#B91C1C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {showSchemeRecalc && (
          <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4">
            <MarkingSchemeEditor
              scheme={activeResult.markingScheme}
              onChange={handleRecalculate}
              compact
            />
          </div>
        )}

        {/* Score Breakdown Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5">
            <div className="text-xs font-medium text-[#1E40AF]">Total Marks</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
              {activeResult.totalMarks}
              <span className="text-sm font-normal text-[#526071]">/{activeResult.maxMarks}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3.5">
            <div className="text-xs font-medium text-[#526071]">Accuracy</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
              {activeResult.accuracy}%
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3.5">
            <div className="text-xs font-medium text-[#526071]">Attempted</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
              {activeResult.attempted}
              <span className="text-sm font-normal text-[#64748B]">/{activeResult.totalQuestions}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3.5">
            <div className="text-xs font-medium text-[#065F46]">Correct</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#047857] tabular-nums">
              {activeResult.correct}
            </div>
          </div>

          <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5">
            <div className="text-xs font-medium text-[#991B1B]">
              Incorrect{activeResult.partial > 0 ? ' / Partial' : ''}
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[#B91C1C] tabular-nums">
              {activeResult.incorrect}
              {activeResult.partial > 0 ? (
                <span className="text-sm font-normal text-[#92400E]"> +{activeResult.partial}p</span>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3.5">
            <div className="text-xs font-medium text-[#526071]">Unattempted</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#475569] tabular-nums">
              {activeResult.unattempted}
            </div>
          </div>
        </div>
      </section>

      {/* Chapter-wise Performance Report */}
      <section className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A]">Chapter-wise Performance Report</h3>
          <p className="text-xs text-[#526071]">Accuracy percentage and marks breakdown across every tested chapter.</p>
        </div>

        {chartData.length > 0 && (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EC" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fontSize: 11, fill: '#526071' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11, fill: '#0F172A' }}
                />
                <Tooltip
                  formatter={(value: unknown) => [`${String(value)}%`, 'Accuracy']}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E6EC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="accuracy" radius={[0, 6, 6, 0]} barSize={20}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={entry.subject === 'Chemistry' ? '#0F766E' : '#3730A3'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#526071]">
                <th className="py-2.5 pr-4">Chapter</th>
                <th className="px-3 py-2.5">Subject</th>
                <th className="px-3 py-2.5 text-right">Qs</th>
                <th className="px-3 py-2.5 text-right">Attempted</th>
                <th className="px-3 py-2.5 text-right">Correct</th>
                <th className="px-3 py-2.5 text-right">Incorrect</th>
                <th className="px-3 py-2.5 text-right">Marks</th>
                <th className="py-2.5 pl-3 text-right">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {activeResult.chapterBreakdown.map((ch) => (
                <tr key={`${ch.subject}-${ch.chapter}`} className="text-xs sm:text-sm">
                  <td className="py-3 pr-4 font-medium text-[#0F172A]">{ch.chapter}</td>
                  <td
                    className={`px-3 py-3 font-medium ${
                      ch.subject === 'Chemistry' ? 'text-[#0F766E]' : 'text-[#3730A3]'
                    }`}
                  >
                    {ch.subject}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#334155]">{ch.total}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#334155]">{ch.attempted}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#047857]">{ch.correct}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#B91C1C]">
                    {ch.incorrect}
                    {ch.partial > 0 ? `+${ch.partial}p` : ''}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#0F172A]">
                    {ch.marks}/{ch.maxMarks}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono font-semibold tabular-nums text-[#0F172A]">
                    {ch.accuracy}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detailed Answer Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#0F172A]">Detailed Answer Review</h3>
          <div className="flex items-center gap-1 rounded-lg bg-[#E9EDF3] p-1">
            {(
              [
                ['all', `All (${activeResult.totalQuestions})`],
                ['correct', `Correct (${activeResult.correct})`],
                ['incorrect', `Incorrect (${activeResult.incorrect + activeResult.partial})`],
                ['unattempted', `Unattempted (${activeResult.unattempted})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setReviewFilter(key)}
                className={`min-h-[34px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  reviewFilter === key
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#526071] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredReview.map((qr) => {
            const q = questionMap[qr.questionId];
            if (!q) return null;
            const qIdx = activeResult.questionResults.findIndex((r) => r.questionId === qr.questionId);
            const isBookmarked = bookmarks.includes(q.id);

            const yourAnswerText = (() => {
              const ua = qr.userAnswer;
              if (!ua) return 'Not attempted';
              if (ua.kind === 'single') return ua.option ?? 'Not attempted';
              if (ua.kind === 'multiple') return ua.options.length > 0 ? ua.options.join(', ') : 'Not attempted';
              return ua.value.trim() || 'Not attempted';
            })();

            const officialAnswerText =
              q.type === 'numerical'
                ? formatNumericalAnswer(q)
                : q.correctOptions && q.correctOptions.length > 0
                ? q.correctOptions.join(', ')
                : 'Unavailable (Scan QR)';

            return (
              <article
                key={qr.questionId}
                className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                        Q{qIdx + 1}
                      </span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                      {qr.status === 'correct' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Correct
                        </span>
                      )}
                      {qr.status === 'partial' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#92400E]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Partial
                        </span>
                      )}
                      {qr.status === 'incorrect' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C]">
                          <XCircle className="h-3.5 w-3.5" />
                          Incorrect
                        </span>
                      )}
                      {qr.status === 'unattempted' && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#64748B]">
                          <MinusCircle className="h-3.5 w-3.5" />
                          Unattempted
                        </span>
                      )}
                      <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                      <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                        {qr.marksAwarded > 0 ? `+${qr.marksAwarded}` : qr.marksAwarded} / {qr.maxMarks} marks
                      </span>
                    </div>
                    <QuestionMeta question={q} showDifficulty />
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(q.id)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                      isBookmarked
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#E2E6EC] bg-white text-[#475569]'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-[#1D4ED8]' : ''}`} />
                    <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
                  </button>
                </div>

                {q.source && (q.source.cropBox || q.source.cropBoxes?.length) ? (
                  <PdfQuestionCrop
                    source={q.source}
                    alt={`Question ${qIdx + 1} cropped panel`}
                  />
                ) : (
                  <>
                    <div className="text-[15px] text-[#0F172A]">
                      <MathText content={q.prompt} />
                    </div>

                    {q.options && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt) => {
                          const isCorrect = q.correctOptions?.includes(opt.id);
                          const isChosen =
                            (qr.userAnswer?.kind === 'single' && qr.userAnswer.option === opt.id) ||
                            (qr.userAnswer?.kind === 'multiple' && qr.userAnswer.options.includes(opt.id));

                          let cardClass = 'border-[#F1F5F9] bg-[#F8FAFC] text-[#334155]';
                          if (isCorrect) cardClass = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
                          else if (isChosen && !isCorrect) cardClass = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';

                          return (
                            <div
                              key={opt.id}
                              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${cardClass}`}
                            >
                              <span className="font-mono text-xs font-semibold pt-0.5 shrink-0">
                                {opt.id}.
                              </span>
                              <div className="min-w-0 flex-1">
                                <MathText content={opt.text} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs sm:text-sm border-t border-[#F1F5F9] pt-3">
                  <div>
                    <span className="text-[#526071]">Your response: </span>
                    <span className="font-mono font-semibold text-[#0F172A]">{yourAnswerText}</span>
                  </div>
                  <div>
                    <span className="text-[#526071]">Correct answer: </span>
                    <span className="font-mono font-semibold text-[#047857]">{officialAnswerText}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 text-sm text-[#334155] space-y-1.5">
                  <div className="text-xs font-semibold text-[#0F172A]">Step-by-step solution</div>
                  <MathText content={q.solution} />
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
