import React, { useMemo, useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { Question, Subject, TestResult } from '../types';

interface ChapterWiseViewProps {
  questions: Question[];
  results: TestResult[];
  onStartChapterTest: (subject: Subject, chapter: string, chapterQuestions: Question[]) => void;
  onBrowseChapter: (subject: Subject, chapter: string) => void;
}

interface ChapterCardData {
  subject: Subject;
  chapter: string;
  questions: Question[];
  singleCount: number;
  multipleCount: number;
  numericalCount: number;
  yearsRange: string;
  attempted: number;
  correct: number;
  accuracy: number | null;
}

export const ChapterWiseView: React.FC<ChapterWiseViewProps> = ({
  questions,
  results,
  onStartChapterTest,
  onBrowseChapter,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<'All' | Subject>('All');

  const chapters = useMemo<ChapterCardData[]>(() => {
    const map = new Map<string, Question[]>();
    for (const q of questions) {
      const key = `${q.subject}::${q.chapter}`;
      const list = map.get(key) ?? [];
      list.push(q);
      map.set(key, list);
    }

    const perf = new Map<string, { attempted: number; correct: number }>();
    for (const r of results) {
      for (const qr of r.questionResults) {
        const key = `${qr.subject}::${qr.chapter}`;
        const cur = perf.get(key) ?? { attempted: 0, correct: 0 };
        if (qr.status !== 'unattempted') {
          cur.attempted += 1;
          if (qr.status === 'correct') cur.correct += 1;
        }
        perf.set(key, cur);
      }
    }

    return Array.from(map.entries())
      .map(([key, list]) => {
        const [subject, chapter] = key.split('::') as [Subject, string];
        const years = Array.from(new Set(list.map((q) => q.year))).sort((a, b) => a - b);
        const yearsRange = years.length > 1 ? `${years[0]}–${years[years.length - 1]}` : String(years[0]);
        const p = perf.get(key) ?? { attempted: 0, correct: 0 };
        return {
          subject,
          chapter,
          questions: list,
          singleCount: list.filter((q) => q.type === 'single').length,
          multipleCount: list.filter((q) => q.type === 'multiple').length,
          numericalCount: list.filter((q) => q.type === 'numerical').length,
          yearsRange,
          attempted: p.attempted,
          correct: p.correct,
          accuracy: p.attempted > 0 ? Math.round((p.correct / p.attempted) * 100) : null,
        };
      })
      .sort((a, b) => a.subject.localeCompare(b.subject) || a.chapter.localeCompare(b.chapter));
  }, [questions, results]);

  const visible =
    subjectFilter === 'All'
      ? chapters
      : chapters.filter((c) => c.subject === subjectFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Chapter-wise Practice
          </h1>
          <p className="text-sm text-[#526071]">
            Focus on one chapter at a time and track your accuracy across attempts.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#E9EDF3] p-1 self-start sm:self-auto">
          {(['All', 'Chemistry', 'Maths'] as const).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`min-h-[36px] rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((ch) => (
          <article
            key={`${ch.subject}-${ch.chapter}`}
            className="flex flex-col justify-between rounded-2xl border border-[#E2E6EC] bg-white p-5 space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#526071]">
                <span
                  className={`font-medium ${
                    ch.subject === 'Chemistry' ? 'text-[#0F766E]' : 'text-[#3730A3]'
                  }`}
                >
                  {ch.subject}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                <span className="font-mono tabular-nums">{ch.yearsRange}</span>
                <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                <span className="font-mono tabular-nums">{ch.questions.length} Qs</span>
              </div>

              <h2 className="text-base font-semibold text-[#0F172A]">{ch.chapter}</h2>

              <div className="text-xs text-[#64748B] tabular-nums">
                {ch.singleCount} Single · {ch.multipleCount} Multi · {ch.numericalCount} Numerical
              </div>

              {ch.accuracy !== null && (
                <div className="pt-2 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#526071]">Past accuracy</span>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      {ch.accuracy}% ({ch.correct}/{ch.attempted})
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                    <div
                      className={`h-full rounded-full ${
                        ch.subject === 'Chemistry' ? 'bg-[#0F766E]' : 'bg-[#3730A3]'
                      }`}
                      style={{ width: `${ch.accuracy}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-t border-[#F1F5F9] pt-3.5">
              <button
                type="button"
                onClick={() => onStartChapterTest(ch.subject, ch.chapter, ch.questions)}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                <span>Start Test</span>
              </button>
              <button
                type="button"
                onClick={() => onBrowseChapter(ch.subject, ch.chapter)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-[#E2E6EC] bg-white px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Browse</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
