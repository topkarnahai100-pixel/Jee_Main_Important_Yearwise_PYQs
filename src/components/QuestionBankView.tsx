import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Database,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react';
import { MistakeRecord, Question, QuestionFilters, QuestionType, Subject } from '../types';
import { MathText } from './MathText';
import { PdfQuestionCrop } from './PdfQuestionCrop';
import { QuestionMeta } from './QuestionMeta';
import {
  filterQuestions,
  formatDateShort,
  formatNumericalAnswer,
  formatQuestionTypeShort,
  getDistinctMeta,
} from '../utils/testEngine';

interface QuestionBankViewProps {
  questions: Question[];
  filters: QuestionFilters;
  onFiltersChange: (next: QuestionFilters) => void;
  bookmarks: string[];
  mistakes: Record<string, MistakeRecord>;
  onToggleBookmark: (id: string) => void;
  onStartTest: (title: string, selectedQuestions: Question[]) => void;
  onOpenJsonModal: () => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  questions,
  filters,
  onFiltersChange,
  bookmarks,
  mistakes,
  onToggleBookmark,
  onStartTest,
  onOpenJsonModal,
}) => {
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const meta = useMemo(() => getDistinctMeta(questions), [questions]);
  const availableChapters =
    filters.subject === 'All' ? meta.allChapters : meta.chaptersBySubject[filters.subject];

  const filtered = useMemo(() => filterQuestions(questions, filters), [questions, filters]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageQuestions = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [filters, questions.length]);

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleYear = (year: number) => {
    const next = filters.years.includes(year)
      ? filters.years.filter((y) => y !== year)
      : [...filters.years, year];
    onFiltersChange({ ...filters, years: next });
  };

  const toggleType = (type: QuestionType) => {
    const next = filters.types.includes(type)
      ? filters.types.filter((t) => t !== type)
      : [...filters.types, type];
    onFiltersChange({ ...filters, types: next });
  };

  const toggleChapter = (chapter: string) => {
    const next = filters.chapters.includes(chapter)
      ? filters.chapters.filter((c) => c !== chapter)
      : [...filters.chapters, chapter];
    onFiltersChange({ ...filters, chapters: next });
  };

  const hasActiveFilters =
    filters.subject !== 'All' ||
    filters.chapters.length > 0 ||
    filters.years.length > 0 ||
    filters.types.length > 0 ||
    Boolean(filters.date) ||
    Boolean(filters.session) ||
    Boolean(filters.search.trim());

  const resetFilters = () => {
    onFiltersChange({
      subject: 'All',
      chapters: [],
      years: [],
      types: [],
      date: '',
      session: '',
      search: '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Question Bank
          </h1>
          <p className="text-sm text-[#526071] tabular-nums">
            Showing {filtered.length} of {questions.length} questions ·{' '}
            {questions.some((q) => q.source?.cropVerified)
              ? 'Individual PDF question crops enabled'
              : 'Demo data labelled clearly until real JSON is loaded'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenJsonModal}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <Database className="h-4 w-4 text-[#475569]" />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              onStartTest(
                filters.subject === 'All'
                  ? 'Filtered Question Bank Test'
                  : `${filters.subject} Filtered Test`,
                filtered
              )
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-white" />
            <span>Test Filtered ({filtered.length})</span>
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      <section className="rounded-2xl border border-[#E2E6EC] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
              placeholder="Search question text, chapter, year, or session..."
              className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Subject segmented control */}
            <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
              {(['All', 'Chemistry', 'Maths'] as const).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() =>
                    onFiltersChange({
                      ...filters,
                      subject: subj as 'All' | Subject,
                      chapters:
                        subj === 'All'
                          ? filters.chapters
                          : filters.chapters.filter((ch) => meta.chaptersBySubject[subj].includes(ch)),
                    })
                  }
                  className={`min-h-[34px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filters.subject === subj
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#526071] hover:text-[#0F172A]'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowFiltersMobile((prev) => !prev)}
              className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] sm:hidden whitespace-nowrap shrink-0"
            >
              <span>Filters</span>
              {showFiltersMobile ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className={`${showFiltersMobile ? 'block' : 'hidden'} space-y-4 border-t border-[#F1F5F9] pt-4 sm:block`}>
          {/* Years & Types Row */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#526071]">Year (2020–2026)</div>
              <div className="flex flex-wrap gap-1.5">
                {meta.years.map((year) => {
                  const active = filters.years.includes(year);
                  return (
                    <button
                      key={year}
                      type="button"
                      onClick={() => toggleYear(year)}
                      className={`min-h-[36px] rounded-lg border px-3 font-mono text-xs font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'border-[#E2E6EC] bg-white text-[#475569] hover:border-[#94A3B8]'
                      }`}
                    >
                      {year}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#526071]">Question type</div>
              <div className="flex flex-wrap gap-1.5">
                {(['single', 'multiple', 'numerical'] as QuestionType[]).map((t) => {
                  const active = filters.types.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleType(t)}
                      className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'border-[#E2E6EC] bg-white text-[#475569] hover:border-[#94A3B8]'
                      }`}
                    >
                      {formatQuestionTypeShort(t)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Chapters Row */}
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#526071]">Chapters</div>
            <div className="flex flex-wrap gap-1.5">
              {availableChapters.map((ch) => {
                const active = filters.chapters.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleChapter(ch)}
                    className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#E2E6EC] bg-[#F8FAFC] text-[#334155] hover:border-[#94A3B8]'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Date & Session Filters (only shown if source data supports them) */}
          {(meta.dates.length > 0 || meta.sessions.length > 0 || hasActiveFilters) && (
            <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-end gap-3">
                {meta.dates.length > 0 && (
                  <label className="space-y-1 text-xs text-[#526071]">
                    <span className="block font-medium">Date (optional)</span>
                    <select
                      value={filters.date}
                      onChange={(e) => onFiltersChange({ ...filters, date: e.target.value })}
                      className="min-h-[38px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                    >
                      <option value="">All dates</option>
                      {meta.dates.map((d) => (
                        <option key={d} value={d}>
                          {formatDateShort(d)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {meta.sessions.length > 0 && (
                  <label className="space-y-1 text-xs text-[#526071]">
                    <span className="block font-medium">Session (optional)</span>
                    <select
                      value={filters.session}
                      onChange={(e) => onFiltersChange({ ...filters, session: e.target.value })}
                      className="min-h-[38px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                    >
                      <option value="">All sessions</option>
                      {meta.sessions.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E2E6EC] px-3 text-xs font-medium text-[#526071] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset filters</span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6EC] bg-white px-6 py-16 text-center space-y-3">
          <h3 className="text-base font-semibold text-[#0F172A]">No matching questions</h3>
          <p className="text-sm text-[#526071]">
            Adjust or reset your selected filters to see available questions.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {pageQuestions.map((q, idx) => {
            const isBookmarked = bookmarks.includes(q.id);
            const isExpanded = expandedIds.includes(q.id);
            const mistake = mistakes[q.id];

            return (
              <article
                key={q.id}
                className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#526071]">
                      <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                        #{pageStart + idx + 1}
                      </span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                      <span className="font-mono text-[#64748B]">{q.id}</span>
                      {mistake && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                          <span className="font-medium text-[#B45309]">
                            Missed {mistake.count}×
                          </span>
                        </>
                      )}
                    </div>
                    <QuestionMeta question={q} showDifficulty />
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(q.id)}
                    aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isBookmarked
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#E2E6EC] bg-white text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-[#1D4ED8]' : ''}`} />
                    <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
                  </button>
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

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(q.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    <span>{isExpanded ? 'Hide answer & solution' : 'Show answer & solution'}</span>
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartTest(`${q.chapter} — Single Question`, [q])}
                    className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
                  >
                    <Play className="h-3 w-3" />
                    <span>Attempt in test mode</span>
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
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E6EC] bg-white px-4 py-3">
              <span className="text-xs text-[#526071] tabular-nums">
                Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filtered.length)} of {filtered.length} questions · Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
