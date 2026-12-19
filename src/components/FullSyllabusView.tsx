import React, { useMemo, useState } from 'react';
import { Clock, Play, Settings2 } from 'lucide-react';
import { MarkingScheme, Question } from '../types';
import { pickRandomUnique } from '../utils/testEngine';
import { MarkingSchemeEditor } from './MarkingSchemeEditor';

interface FullSyllabusViewProps {
  questions: Question[];
  defaultMarkingScheme: MarkingScheme;
  onStartFullTest: (
    title: string,
    selectedQuestions: Question[],
    durationMinutes: number,
    scheme: MarkingScheme
  ) => void;
}

interface MockPreset {
  id: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  pool: Question[];
  count: number;
  metaLine: string;
}

export const FullSyllabusView: React.FC<FullSyllabusViewProps> = ({
  questions,
  defaultMarkingScheme,
  onStartFullTest,
}) => {
  const [scheme, setScheme] = useState<MarkingScheme>(defaultMarkingScheme);
  const [showScheme, setShowScheme] = useState(false);

  const presets = useMemo<MockPreset[]>(() => {
    const chem = questions.filter((q) => q.subject === 'Chemistry');
    const math = questions.filter((q) => q.subject === 'Maths');
    const recent = questions.filter((q) => q.year >= 2024);
    const early = questions.filter((q) => q.year <= 2023);
    const numerical = questions.filter((q) => q.type === 'numerical');
    const multi = questions.filter((q) => q.type === 'multiple');

    const mathPaperCount = Math.min(25, math.length);
    const mixedCount = chem.length > 0 ? Math.min(50, questions.length) : Math.min(25, questions.length);
    const recentCount = Math.min(25, recent.length);
    const earlyCount = Math.min(25, early.length);
    const numMultiPool = [...numerical, ...multi];
    const numMultiCount = Math.min(20, numMultiPool.length);

    return [
      {
        id: 'full-math',
        title: 'JEE Main Maths Paper (25 Qs)',
        subtitle:
          'Random 25-question full-syllabus Mathematics mock modeled on the official JEE Main section length.',
        durationMinutes: Math.max(15, Math.round(mathPaperCount * 2.4)),
        pool: math,
        count: mathPaperCount,
        metaLine: `${mathPaperCount} Qs from ${math.length} Maths PYQs · All chapters`,
      },
      {
        id: 'full-all',
        title: chem.length > 0 ? 'Balanced Mixed Mock (Chem + Maths)' : 'Full Syllabus Mixed Marathon (25 Qs)',
        subtitle:
          chem.length > 0
            ? 'Covers Chemistry and Mathematics randomly without repeats for a balanced timed mock.'
            : 'Draws 25 distinct questions spanning 2020–2026 across all Mathematics chapters.',
        durationMinutes: Math.max(15, Math.round(mixedCount * 2.2)),
        pool: questions,
        count: mixedCount,
        metaLine:
          chem.length > 0
            ? `${mixedCount} Qs · ${chem.length} Chem / ${math.length} Maths pool`
            : `${mixedCount} Qs · All years 2020–2026 · Random draw`,
      },
      {
        id: 'full-recent',
        title: 'Recent Years Mock (2024–2026)',
        subtitle: 'Focused timed mock drawn randomly from the latest three JEE Main years.',
        durationMinutes: Math.max(15, Math.round(recentCount * 2.4)),
        pool: recent,
        count: recentCount,
        metaLine: `${recentCount} Qs from ${recent.length} PYQs · 2024–2026`,
      },
      {
        id: 'full-early',
        title: 'Archive PYQ Mock (2020–2023)',
        subtitle: 'Randomized full-syllabus practice drawn exclusively from 2020–2023 papers.',
        durationMinutes: Math.max(15, Math.round(earlyCount * 2.4)),
        pool: early,
        count: earlyCount,
        metaLine: `${earlyCount} Qs from ${early.length} PYQs · 2020–2023`,
      },
      {
        id: 'full-num-multi',
        title: 'High-Precision Numerical & Multi-Correct',
        subtitle: 'Test conceptual depth without guessing — includes only numerical entry and multiple-correct MCQs.',
        durationMinutes: Math.max(15, Math.round(numMultiCount * 2.5)),
        pool: numMultiPool,
        count: numMultiCount,
        metaLine: `${numMultiCount} Qs · ${numerical.length} Numerical · ${multi.length} Multi-correct pool`,
      },
      ...(chem.length > 0
        ? [
            {
              id: 'full-chem',
              title: 'Chemistry Full Syllabus Mock',
              subtitle:
                'All available chapters in Chemistry including Bonding, Thermodynamics, Equilibrium, Electrochemistry, Kinetics, and Coordination.',
              durationMinutes: Math.max(15, Math.min(25, chem.length) * 2),
              pool: chem,
              count: Math.min(25, chem.length),
              metaLine: `${Math.min(25, chem.length)} Qs · Chemistry only · All types`,
            },
          ]
        : [
            {
              id: 'full-sprint-15',
              title: 'Quick 15-Question Speed Drill',
              subtitle: 'Short 30-minute timed drill across random chapters to sharpen accuracy under pressure.',
              durationMinutes: 30,
              pool: math,
              count: Math.min(15, math.length),
              metaLine: `${Math.min(15, math.length)} Qs · 2 min per question · Mixed difficulty`,
            },
          ]),
    ];
  }, [questions]);

  const handleLaunch = (preset: MockPreset) => {
    if (preset.pool.length === 0) return;
    const randomized = pickRandomUnique(preset.pool, preset.count);
    onStartFullTest(preset.title, randomized, preset.durationMinutes, scheme);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Full Syllabus Tests
          </h1>
          <p className="text-sm text-[#526071]">
            Structured mock papers assembled from the active question bank with configurable marking rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowScheme((prev) => !prev)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Settings2 className="h-4 w-4 text-[#475569]" />
          <span>{showScheme ? 'Hide marking scheme' : 'Configure marking scheme'}</span>
        </button>
      </div>

      {showScheme && (
        <section className="rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6">
          <MarkingSchemeEditor scheme={scheme} onChange={setScheme} compact />
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {presets.map((preset) => (
          <article
            key={preset.id}
            className="flex flex-col justify-between rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#526071] tabular-nums">
                {preset.metaLine}
              </div>
              <h2 className="text-lg font-semibold text-[#0F172A]">{preset.title}</h2>
              <p className="text-sm text-[#526071] leading-relaxed">{preset.subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-4">
              <div className="flex items-center gap-4 text-xs text-[#475569] font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                  {preset.durationMinutes} min
                </span>
                <span>
                  Max {preset.count * scheme.singleCorrect} marks
                </span>
              </div>

              <button
                type="button"
                disabled={preset.pool.length === 0}
                onClick={() => handleLaunch(preset)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                <span>Start Mock</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
