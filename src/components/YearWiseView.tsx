import React, { useMemo } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { Question } from '../types';
import { formatDateShort, YEARS_RANGE } from '../utils/testEngine';

interface YearWiseViewProps {
  questions: Question[];
  onStartYearTest: (title: string, yearQuestions: Question[]) => void;
  onBrowseYear: (year: number, session?: string, date?: string) => void;
}

export const YearWiseView: React.FC<YearWiseViewProps> = ({
  questions,
  onStartYearTest,
  onBrowseYear,
}) => {
  const yearGroups = useMemo(() => {
    const years = Array.from(new Set([...YEARS_RANGE, ...questions.map((q) => q.year)])).sort(
      (a, b) => b - a
    );
    return years.map((year) => {
      const list = questions.filter((q) => q.year === year);
      const chemCount = list.filter((q) => q.subject === 'Chemistry').length;
      const mathCount = list.filter((q) => q.subject === 'Maths').length;

      // Build optional session/date buckets
      const bucketMap = new Map<string, { label: string; session?: string; date?: string; items: Question[] }>();
      for (const q of list) {
        if (!q.session && !q.date) continue;
        const key = `${q.date ?? ''}::${q.session ?? ''}`;
        const labelParts = [];
        if (q.date) labelParts.push(formatDateShort(q.date));
        if (q.session) labelParts.push(q.session);
        const existing = bucketMap.get(key) ?? {
          label: labelParts.join(' · '),
          session: q.session,
          date: q.date,
          items: [],
        };
        existing.items.push(q);
        bucketMap.set(key, existing);
      }

      return {
        year,
        questions: list,
        chemCount,
        mathCount,
        sessions: Array.from(bucketMap.values()).sort((a, b) =>
          (b.date ?? '').localeCompare(a.date ?? '') || a.label.localeCompare(b.label)
        ),
      };
    });
  }, [questions]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          Year-wise PYQs (2020–2026)
        </h1>
        <p className="text-sm text-[#526071]">
          Practice complete year sets or jump into specific date and session papers when available in the dataset.
        </p>
      </div>

      <div className="space-y-4">
        {yearGroups.map((group) => (
          <section
            key={group.year}
            className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {group.year}
                  </h2>
                  <span className="text-xs text-[#526071] tabular-nums">
                    {group.questions.length} questions · {group.chemCount} Chemistry · {group.mathCount} Maths
                  </span>
                </div>
                {group.questions.some((q) => q.isDemo) && (
                  <p className="text-xs text-[#92400E]">Includes clearly labelled demo sample questions</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={group.questions.length === 0}
                  onClick={() =>
                    onStartYearTest(`JEE PYQ ${group.year} Set`, group.questions)
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  <span>Start {group.year} Test</span>
                </button>
                <button
                  type="button"
                  disabled={group.questions.length === 0}
                  onClick={() => onBrowseYear(group.year)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Browse</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {group.sessions.length > 0 && (
              <div className="grid gap-2.5 border-t border-[#F1F5F9] pt-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.sessions.map((s) => (
                  <div
                    key={s.label}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#0F172A]">
                        {s.label}
                      </div>
                      <div className="text-[11px] text-[#526071] tabular-nums">
                        {s.items.length} {s.items.length === 1 ? 'question' : 'questions'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onStartYearTest(`${group.year} · ${s.label}`, s.items)
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#1D4ED8] bg-white px-2.5 text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] whitespace-nowrap"
                      >
                        <Play className="h-3 w-3 fill-[#1D4ED8]" />
                        <span>Test</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onBrowseYear(group.year, s.session, s.date)}
                        className="inline-flex min-h-[34px] items-center rounded-md border border-[#E2E6EC] bg-white px-2 text-xs text-[#475569] hover:text-[#0F172A]"
                        title="Browse session questions"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
