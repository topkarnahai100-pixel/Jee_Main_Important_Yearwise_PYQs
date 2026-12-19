import React from 'react';
import { MarkingScheme } from '../types';
import { DEFAULT_MARKING_SCHEME } from '../utils/storage';

interface MarkingSchemeEditorProps {
  scheme: MarkingScheme;
  onChange: (next: MarkingScheme) => void;
  compact?: boolean;
}

export const MarkingSchemeEditor: React.FC<MarkingSchemeEditorProps> = ({
  scheme,
  onChange,
  compact = false,
}) => {
  const update = <K extends keyof MarkingScheme>(key: K, value: MarkingScheme[K]) => {
    onChange({ ...scheme, [key]: value });
  };

  const applyPreset = (preset: 'main' | 'no-neg' | 'adv') => {
    if (preset === 'main') {
      onChange({ ...DEFAULT_MARKING_SCHEME });
    } else if (preset === 'no-neg') {
      onChange({
        singleCorrect: 4,
        singleIncorrect: 0,
        multipleCorrect: 4,
        multipleIncorrect: 0,
        multiplePartialMode: 'none',
        numericalCorrect: 4,
        numericalIncorrect: 0,
      });
    } else {
      onChange({
        singleCorrect: 3,
        singleIncorrect: -1,
        multipleCorrect: 4,
        multipleIncorrect: -2,
        multiplePartialMode: 'jee-adv',
        numericalCorrect: 4,
        numericalIncorrect: 0,
      });
    }
  };

  const numClass =
    'w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-mono tabular-nums text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15 min-h-[40px]';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[#0F172A]">Marking scheme</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('main')}
            className="rounded-md border border-[#E2E6EC] bg-white px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            JEE Main (+4/-1)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('adv')}
            className="rounded-md border border-[#E2E6EC] bg-white px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            Partial (+4/-2)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('no-neg')}
            className="rounded-md border border-[#E2E6EC] bg-white px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            No negative
          </button>
        </div>
      </div>

      <div className={`grid gap-3 ${compact ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-3'}`}>
        <div className="space-y-2 rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3">
          <div className="text-xs font-semibold text-[#334155]">Single-correct MCQ</div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-xs text-[#526071]">
              <span>Correct</span>
              <input
                type="number"
                step="1"
                value={scheme.singleCorrect}
                onChange={(e) => update('singleCorrect', Number(e.target.value))}
                className={numClass}
              />
            </label>
            <label className="space-y-1 text-xs text-[#526071]">
              <span>Incorrect</span>
              <input
                type="number"
                step="1"
                value={scheme.singleIncorrect}
                onChange={(e) => update('singleIncorrect', Number(e.target.value))}
                className={numClass}
              />
            </label>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3">
          <div className="text-xs font-semibold text-[#334155]">Multiple-correct MCQ</div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-xs text-[#526071]">
              <span>All correct</span>
              <input
                type="number"
                step="1"
                value={scheme.multipleCorrect}
                onChange={(e) => update('multipleCorrect', Number(e.target.value))}
                className={numClass}
              />
            </label>
            <label className="space-y-1 text-xs text-[#526071]">
              <span>Incorrect</span>
              <input
                type="number"
                step="1"
                value={scheme.multipleIncorrect}
                onChange={(e) => update('multipleIncorrect', Number(e.target.value))}
                className={numClass}
              />
            </label>
          </div>
          <label className="flex items-center gap-2 pt-1 text-xs text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              checked={scheme.multiplePartialMode === 'jee-adv'}
              onChange={(e) => update('multiplePartialMode', e.target.checked ? 'jee-adv' : 'none')}
              className="h-4 w-4 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <span>Award +1 per correct subset option</span>
          </label>
        </div>

        <div className="space-y-2 rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3">
          <div className="text-xs font-semibold text-[#334155]">Numerical</div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-xs text-[#526071]">
              <span>Correct</span>
              <input
                type="number"
                step="1"
                value={scheme.numericalCorrect}
                onChange={(e) => update('numericalCorrect', Number(e.target.value))}
                className={numClass}
              />
            </label>
            <label className="space-y-1 text-xs text-[#526071]">
              <span>Incorrect</span>
              <input
                type="number"
                step="1"
                value={scheme.numericalIncorrect}
                onChange={(e) => update('numericalIncorrect', Number(e.target.value))}
                className={numClass}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
