import React, { useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, Play, Trash2 } from 'lucide-react';
import { MistakeRecord, Question, Subject } from '../types';
import { MathText } from './MathText';
import { PdfQuestionCrop } from './PdfQuestionCrop';
import { QuestionMeta } from './QuestionMeta';
import { formatDateShort, formatNumericalAnswer } from '../utils/testEngine';

interface BookmarksViewProps {
  questions: Question[];
  bookmarks: string[];
  mistakes: Record<string, MistakeRecord>;
  onToggleBookmark: (id: string) => void;
  onRemoveMistake: (id: string) => void;
  onStartTest: (title: string, selectedQuestions: Question[]) => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  questions,
  bookmarks,
  mistakes,
  onToggleBookmark,
  onRemoveMistake,
  onStartTest,
}) => {
  const [tab, setTab] = useState<'bookmarks' | 'mistakes'>('bookmarks');
  const [subjectFilter, setSubjectFilter] = useState<'All' | Subject>('All');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const bookmarkedQuestions = questions.filter((q) => bookmarks.includes(q.id));
  const mistakeQuestions = questions.filter((q) => Boolean(mistakes[q.id]));

  const activeList = (tab === 'bookmarks' ? bookmarkedQuestions : mistakeQuestions).filter(
    (q) => subjectFilter === 'All' || q.subject === subjectFilter
  );

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Bookmarked Questions
          </h1>
          <p className="text-sm text-[#526071]">
            Review saved questions and retry mistakes recorded automatically from your submitted tests.
          </p>
        </div>

        <button
          type="button"
          disabled={activeList.length === 0}
          onClick={() =>
            onStartTest(
              tab === 'bookmarks' ? 'Bookmarked Revision Test' : 'Mistakes Retry Test',
              activeList
            )
          }
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Play className="h-3.5 w-3.5 fill-white" />
          <span>
            Practice {tab === 'bookmarks' ? 'Bookmarks' : 'Mistakes'} ({activeList.length})
          </span>
        </button>
      </div>

      {/* Tabs + Subject Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-[#E9EDF3] p-1">
          <button
            type="button"
            onClick={() => setTab('bookmarks')}
            className={`min-h-[36px] rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              tab === 'bookmarks'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#526071] hover:text-[#0F172A]'
            }`}
          >
            Bookmarks ({bookmarkedQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={`min-h-[36px] rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              tab === 'mistakes'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#526071] hover:text-[#0F172A]'
            }`}
          >
            Mistake Log ({mistakeQuestions.length})
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#E9EDF3] p-1">
          {(['All', 'Chemistry', 'Maths'] as const).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`min-h-[34px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subjectFilter === subj
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#526071] hover:text-[#0F172A]'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      {activeList.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6EC] bg-white px-6 py-16 text-center space-y-2">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {tab === 'bookmarks' ? 'No bookmarked questions yet' : 'No recorded mistakes'}
          </h2>
          <p className="mx-auto max-w-sm text-sm text-[#526071]">
            {tab === 'bookmarks'
              ? 'Save tricky questions while browsing the Question Bank or inside an active test to revisit them here.'
              : 'Questions you answer incorrectly in submitted tests are tracked here until you answer them correctly.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((q) => {
            const isExpanded = expandedIds.includes(q.id);
            const mistake = mistakes[q.id];
            const isBookmarked = bookmarks.includes(q.id);

            return (
              <article
                key={q.id}
                className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <QuestionMeta question={q} showDifficulty />
                    {tab === 'mistakes' && mistake && (
                      <p className="text-xs font-medium text-[#B45309] tabular-nums">
                        Missed {mistake.count} {mistake.count === 1 ? 'time' : 'times'} · Last missed{' '}
                        {formatDateShort(mistake.lastMissedAt)}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isBookmarked
                          ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'border-[#E2E6EC] bg-white text-[#475569]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-[#1D4ED8]' : ''}`} />
                      <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                    </button>

                    {tab === 'mistakes' && (
                      <button
                        type="button"
                        onClick={() => onRemoveMistake(q.id)}
                        title="Remove from mistake log"
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#E2E6EC] bg-white px-2.5 text-xs text-[#64748B] hover:border-[#FCA5A5] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {q.source && (q.source.cropBox || q.source.cropBoxes?.length) ? (
                  <PdfQuestionCrop
                    source={q.source}
                    alt={`Question ${q.questionNumber ?? q.id} cropped panel`}
                  />
                ) : (
                  <>
                    <div className="text-[15px] text-[#0F172A]">
                      <MathText content={q.prompt} />
                    </div>

                    {q.options && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt) => {
                          const isCorrect = isExpanded && q.correctOptions?.includes(opt.id);
                          return (
                            <div
                              key={opt.id}
                              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                                isCorrect
                                  ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                                  : 'border-[#F1F5F9] bg-[#F8FAFC] text-[#334155]'
                              }`}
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

                <div className="border-t border-[#F1F5F9] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(q.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    <span>{isExpanded ? 'Hide solution' : 'Show answer & solution'}</span>
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                </div>

                {isExpanded && (
                  <div className="space-y-2 rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 text-sm text-[#334155]">
                    <div className="font-semibold text-[#065F46]">
                      Answer:{' '}
                      <span className="font-mono">
                        {q.type === 'numerical'
                          ? formatNumericalAnswer(q)
                          : q.correctOptions?.length
                          ? q.correctOptions.join(', ')
                          : 'Unavailable (Scan QR)'}
                      </span>
                    </div>
                    <MathText content={q.solution} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
