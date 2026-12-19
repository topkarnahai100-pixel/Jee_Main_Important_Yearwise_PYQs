import React, { useEffect, useMemo, useState } from 'react';
import { Play, AlertCircle } from 'lucide-react';
import { MarkingScheme, Question, QuestionType } from '../types';
import {
  formatDateShort,
  formatQuestionType,
  getDistinctMeta,
  pickRandomUnique,
} from '../utils/testEngine';
import { MarkingSchemeEditor } from './MarkingSchemeEditor';

interface CustomTestViewProps {
  questions: Question[];
  defaultMarkingScheme: MarkingScheme;
  onStartCustomTest: (
    title: string,
    selectedQuestions: Question[],
    durationMinutes: number,
    markingScheme: MarkingScheme
  ) => void;
}

export const CustomTestView: React.FC<CustomTestViewProps> = ({
  questions,
  defaultMarkingScheme,
  onStartCustomTest,
}) => {
  const meta = useMemo(() => getDistinctMeta(questions), [questions]);

  const [title, setTitle] = useState('Custom Practice Test');
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    'single',
    'multiple',
    'numerical',
  ]);
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [durationMinutes, setDurationMinutes] = useState<number>(20);
  const [scheme, setScheme] = useState<MarkingScheme>(defaultMarkingScheme);

  const matchingPool = useMemo(() => {
    return questions.filter((q) => {
      if (selectedChapters.length > 0 && !selectedChapters.includes(q.chapter)) return false;
      if (selectedYears.length > 0 && !selectedYears.includes(q.year)) return false;
      if (selectedTypes.length > 0 && !selectedTypes.includes(q.type)) return false;
      if (selectedSession && (q.session ?? '') !== selectedSession) return false;
      if (selectedDate && (q.date ?? '') !== selectedDate) return false;
      return true;
    });
  }, [questions, selectedChapters, selectedYears, selectedTypes, selectedSession, selectedDate]);

  useEffect(() => {
    if (matchingPool.length === 0) return;
    if (questionCount > matchingPool.length) {
      setQuestionCount(matchingPool.length);
    } else if (questionCount < 1) {
      setQuestionCount(Math.min(5, matchingPool.length));
    }
  }, [matchingPool.length, questionCount]);

  const toggleChapter = (chapter: string) => {
    setSelectedChapters((prev) =>
      prev.includes(chapter) ? prev.filter((c) => c !== chapter) : [...prev, chapter]
    );
  };

  const toggleSubjectChapters = (subject: 'Chemistry' | 'Maths') => {
    const subjChs = meta.chaptersBySubject[subject];
    const allSelected = subjChs.every((ch) => selectedChapters.includes(ch));
    if (allSelected) {
      setSelectedChapters((prev) => prev.filter((ch) => !subjChs.includes(ch)));
    } else {
      setSelectedChapters((prev) => Array.from(new Set([...prev, ...subjChs])));
    }
  };

  const toggleYear = (year: number) => {
    setSelectedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    );
  };

  const toggleType = (type: QuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleGenerate = () => {
    if (matchingPool.length === 0 || selectedTypes.length === 0) return;
    const count = Math.min(Math.max(1, questionCount), matchingPool.length);
    const chosen = pickRandomUnique(matchingPool, count);
    onStartCustomTest(
      title.trim() || 'Custom Practice Test',
      chosen,
      Math.max(1, durationMinutes),
      scheme
    );
  };

  const effectiveCount =
    matchingPool.length === 0 ? 0 : Math.min(Math.max(1, questionCount), matchingPool.length);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          Create Custom Test
        </h1>
        <p className="text-sm text-[#526071]">
          Combine any chapters, years, and question types. Questions are picked randomly without repeats.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Configuration Form */}
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-5">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#0F172A]">Test name</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Organic + Calculus Sprint"
                className="w-full min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </label>

            {/* Chapters Selection */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#0F172A]">
                  Chapters{' '}
                  <span className="font-normal text-[#526071]">
                    ({selectedChapters.length === 0 ? 'All chapters included' : `${selectedChapters.length} selected`})
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleSubjectChapters('Chemistry')}
                    className="font-medium text-[#0F766E] hover:underline"
                  >
                    Toggle all Chem
                  </button>
                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                  <button
                    type="button"
                    onClick={() => toggleSubjectChapters('Maths')}
                    className="font-medium text-[#3730A3] hover:underline"
                  >
                    Toggle all Maths
                  </button>
                  {selectedChapters.length > 0 && (
                    <>
                      <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                      <button
                        type="button"
                        onClick={() => setSelectedChapters([])}
                        className="font-medium text-[#526071] hover:text-[#0F172A]"
                      >
                        Clear
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {(['Chemistry', 'Maths'] as const).map((subj) => (
                  <div
                    key={subj}
                    className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3.5 space-y-2.5"
                  >
                    <div
                      className={`text-xs font-semibold ${
                        subj === 'Chemistry' ? 'text-[#0F766E]' : 'text-[#3730A3]'
                      }`}
                    >
                      {subj}
                    </div>
                    <div className="space-y-1.5">
                      {meta.chaptersBySubject[subj].map((ch) => {
                        const checked = selectedChapters.includes(ch);
                        const chCount = questions.filter((q) => q.subject === subj && q.chapter === ch).length;
                        return (
                          <label
                            key={ch}
                            className="flex min-h-[36px] cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm hover:bg-white transition-colors"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleChapter(ch)}
                                className="h-4 w-4 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                              />
                              <span className="truncate text-[#0F172A]">{ch}</span>
                            </span>
                            <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                              {chCount}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Years Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#0F172A]">
                  Years{' '}
                  <span className="font-normal text-[#526071]">
                    ({selectedYears.length === 0 ? 'All years 2020–2026' : `${selectedYears.length} selected`})
                  </span>
                </span>
                {selectedYears.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedYears([])}
                    className="text-xs font-medium text-[#526071] hover:text-[#0F172A]"
                  >
                    Clear years
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {meta.years.map((year) => {
                  const active = selectedYears.includes(year);
                  return (
                    <button
                      key={year}
                      type="button"
                      onClick={() => toggleYear(year)}
                      className={`min-h-[40px] rounded-lg border px-4 font-mono text-xs font-semibold tabular-nums transition-colors ${
                        active
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#1D4ED8]'
                      }`}
                    >
                      {year}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Types */}
            <div className="space-y-2">
              <span className="text-sm font-semibold text-[#0F172A]">Question types</span>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {(['single', 'multiple', 'numerical'] as QuestionType[]).map((t) => {
                  const checked = selectedTypes.includes(t);
                  return (
                    <label
                      key={t}
                      className={`flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                        checked
                          ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#0F172A]'
                          : 'border-[#E2E6EC] bg-white text-[#475569] hover:border-[#94A3B8]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleType(t)}
                        className="h-4 w-4 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                      />
                      <span className="text-xs font-medium">{formatQuestionType(t)}</span>
                    </label>
                  );
                })}
              </div>
              {selectedTypes.length === 0 && (
                <p className="flex items-center gap-1.5 text-xs text-[#B91C1C]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Select at least one question type to generate a test.
                </p>
              )}
            </div>

            {/* Optional Date / Session */}
            {(meta.dates.length > 0 || meta.sessions.length > 0) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {meta.dates.length > 0 && (
                  <label className="space-y-1 text-xs text-[#526071]">
                    <span className="block font-medium">Filter by date (optional)</span>
                    <select
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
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
                    <span className="block font-medium">Filter by session (optional)</span>
                    <select
                      value={selectedSession}
                      onChange={(e) => setSelectedSession(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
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
            )}
          </section>

          <section className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6">
            <MarkingSchemeEditor scheme={scheme} onChange={setScheme} compact />
          </section>
        </div>

        {/* Sticky Summary & Launch Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-6 rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-5">
            <div>
              <div className="text-xs font-medium text-[#526071]">Matching question pool</div>
              <div className="mt-1 font-mono text-3xl font-bold text-[#0F172A] tabular-nums">
                {matchingPool.length}
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Unique questions available for random non-repeating selection.
              </p>
            </div>

            <div className="space-y-4 border-t border-[#F1F5F9] pt-4">
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#0F172A]">Number of questions</span>
                  <span className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                    {effectiveCount}
                  </span>
                </div>
                <input
                  type="range"
                  min={matchingPool.length > 0 ? 1 : 0}
                  max={Math.max(1, matchingPool.length)}
                  disabled={matchingPool.length === 0}
                  value={effectiveCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8]"
                />
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, matchingPool.length)}
                  disabled={matchingPool.length === 0}
                  value={effectiveCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] px-3 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>

              <div className="space-y-1.5">
                <label className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#0F172A]">Duration (minutes)</span>
                  <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                    {durationMinutes} min
                  </span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value)))}
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] px-3 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[10, 20, 30, 45, 60, 120].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDurationMinutes(m)}
                      className={`rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                        durationMinutes === m
                          ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'border-[#E2E6EC] bg-[#F8FAFC] text-[#475569] hover:border-[#94A3B8]'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={matchingPool.length === 0 || selectedTypes.length === 0}
              onClick={handleGenerate}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Play className="h-4 w-4 fill-white" />
              <span>Generate &amp; Start Test</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
