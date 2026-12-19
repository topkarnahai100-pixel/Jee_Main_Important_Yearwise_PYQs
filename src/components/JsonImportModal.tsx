import React, { useState } from 'react';
import { Upload, RotateCcw, X, Download, Check, AlertCircle, FileText } from 'lucide-react';
import { Question } from '../types';
import { normalizeImportedQuestions } from '../utils/storage';

interface JsonImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  isUsingCustom: boolean;
  questionCount: number;
  currentQuestions: Question[];
  onImport: (questions: Question[]) => void;
  onResetToDemo: () => void;
}

const SAMPLE_SCHEMA = `{
  "id": "jee-2025-chem-01",
  "subject": "Chemistry", // or "Maths"
  "chapter": "Thermodynamics",
  "year": 2025,
  "date": "2025-01-24", // optional
  "session": "Session 1", // optional
  "type": "single", // "single" | "multiple" | "numerical"
  "isDemo": false,
  "difficulty": "Moderate", // optional
  "prompt": "Find $\\\\Delta G$ when $\\\\Delta H = -40\\\\ \\\\mathrm{kJ}$...",
  "options": [ // required for single & multiple
    { "id": "A", "text": "$10\\\\ \\\\mathrm{kJ}$" },
    { "id": "B", "text": "$-10\\\\ \\\\mathrm{kJ}$" }
  ],
  "correctOptions": ["B"], // required for single & multiple
  "numericalAnswer": 400, // required for numerical
  "numericalTolerance": 0.01, // optional
  "solution": "Step-by-step LaTeX solution..."
}`;

export const JsonImportModal: React.FC<JsonImportModalProps> = ({
  isOpen,
  onClose,
  isUsingCustom,
  questionCount,
  currentQuestions,
  onImport,
  onResetToDemo,
}) => {
  const [rawJson, setRawJson] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const parseAndApply = (text: string) => {
    setError(null);
    setSuccess(null);
    try {
      const parsed = JSON.parse(text);
      const normalized = normalizeImportedQuestions(parsed);
      if (!normalized) {
        setError(
          'Invalid JSON structure. Provide either the { document, chapters, questions } PDF-crop schema or a flat question array.'
        );
        return;
      }
      onImport(normalized);
      setSuccess(`Loaded ${normalized.length} questions successfully.`);
      setRawJson('');
    } catch {
      setError('Could not parse JSON. Check quotes, commas, and escaped backslashes (\\\\ for LaTeX).');
    }
  };

  const BANK_YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];

  const handleLoadYearBank = async (subject: 'chemistry' | 'mathematics', year: number) => {
    setError(null);
    setSuccess(null);
    const label = subject === 'chemistry' ? 'Chemistry' : 'Mathematics';
    try {
      const res = await fetch(`/data/${year}-${subject}-question-bank.json`);
      if (!res.ok) throw new Error('Dataset not found');
      const json = await res.json();
      const normalized = normalizeImportedQuestions(json);
      if (!normalized) throw new Error('Invalid schema');
      onImport(normalized);
      setSuccess(`Loaded ${normalized.length} JEE Main ${year} ${label} questions with individual PDF crops.`);
    } catch {
      setError(`Could not load /data/${year}-${subject}-question-bank.json.`);
    }
  };

  const handleLoadSubjectAll = async (subject: 'chemistry' | 'mathematics') => {
    setError(null);
    setSuccess(null);
    const label = subject === 'chemistry' ? 'Chemistry' : 'Mathematics';
    try {
      const results = await Promise.allSettled(
        BANK_YEARS.map((yr) =>
          fetch(`/data/${yr}-${subject}-question-bank.json`).then((res) =>
            res.ok ? res.json() : null
          )
        )
      );
      const merged: Question[] = [];
      for (const r of results) {
        if (r.status === 'fulfilled' && r.value) {
          const normalized = normalizeImportedQuestions(r.value);
          if (normalized) merged.push(...normalized);
        }
      }
      if (merged.length === 0) throw new Error('No bundled datasets found');
      onImport(merged);
      setSuccess(`Loaded ${merged.length} JEE Main ${label} questions across 2020–2026.`);
    } catch {
      setError(`Could not load the bundled 2020–2026 ${label} question banks.`);
    }
  };

  const handleLoadAllCombined = async () => {
    setError(null);
    setSuccess(null);
    try {
      const urls = (['chemistry', 'mathematics'] as const).flatMap((subj) =>
        BANK_YEARS.map((yr) => `/data/${yr}-${subj}-question-bank.json`)
      );
      const results = await Promise.allSettled(
        urls.map((url) => fetch(url).then((res) => (res.ok ? res.json() : null)))
      );
      const merged: Question[] = [];
      for (const r of results) {
        if (r.status === 'fulfilled' && r.value) {
          const normalized = normalizeImportedQuestions(r.value);
          if (normalized) merged.push(...normalized);
        }
      }
      if (merged.length === 0) throw new Error('No bundled datasets found');
      onImport(merged);
      setSuccess(`Loaded ${merged.length} JEE Main Chemistry & Mathematics questions across 2020–2026.`);
    } catch {
      setError('Could not load the bundled 2020–2026 Chemistry + Mathematics question banks.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        parseAndApply(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadCurrent = () => {
    const blob = new Blob([JSON.stringify(currentQuestions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isUsingCustom ? 'custom-questions.json' : 'jee-pyq-lab-demo-questions.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="json-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-6 py-4">
          <div>
            <h2 id="json-modal-title" className="text-lg font-semibold text-[#0F172A]">
              Manage Question Data (JSON)
            </h2>
            <p className="text-xs text-[#526071] mt-0.5">
              Currently active: {isUsingCustom ? 'Extracted PDF / Custom dataset' : 'Demo dataset'} · {questionCount} questions
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#526071] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="thin-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Quick Bundled 2020–2026 Chemistry & Mathematics PDF Dataset Card */}
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
                <div>
                  <div className="text-sm font-semibold text-[#0F172A]">
                    JEE Main 2020–2026 Question Banks (2,800 Questions)
                  </div>
                  <p className="mt-0.5 text-xs text-[#334155]">
                    14 year-wise JSON datasets (Chemistry + Mathematics, 200 Qs each) with normalized PDF cropBox coordinates and official answer keys.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLoadAllCombined}
                className="inline-flex min-h-[36px] shrink-0 items-center rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap transition-colors"
              >
                Load All (2800)
              </button>
            </div>

            {(['chemistry', 'mathematics'] as const).map((subj) => {
              const title = subj === 'chemistry' ? 'Chemistry (1,400 Qs)' : 'Mathematics (1,400 Qs)';
              return (
                <div key={subj} className="space-y-2 border-t border-[#DBEAFE] pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0F172A]">{title}</span>
                    <button
                      type="button"
                      onClick={() => handleLoadSubjectAll(subj)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                    >
                      Load all {subj === 'chemistry' ? 'Chem' : 'Maths'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {BANK_YEARS.map((yr) => (
                      <div
                        key={`${subj}-${yr}`}
                        className="flex items-center justify-between gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => handleLoadYearBank(subj, yr)}
                          className="text-xs font-semibold text-[#0F172A] hover:text-[#1D4ED8] tabular-nums whitespace-nowrap"
                          title={`Load ${yr} ${subj === 'chemistry' ? 'Chemistry' : 'Mathematics'} (200 Qs)`}
                        >
                          {yr}
                        </button>
                        <a
                          href={`/data/${yr}-${subj}-question-bank.json`}
                          download={`${yr}-${subj}-question-bank.json`}
                          aria-label={`Download ${yr} ${subj} JSON`}
                          title={`Download ${yr}-${subj}-question-bank.json`}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#1D4ED8]"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] transition-colors">
              <Upload className="h-4 w-4" />
              <span>Upload JSON file</span>
              <input type="file" accept="application/json,.json" onChange={handleFileUpload} className="hidden" />
            </label>
            <button
              type="button"
              onClick={handleDownloadCurrent}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Download active JSON</span>
            </button>
            {isUsingCustom && (
              <button
                type="button"
                onClick={() => {
                  onResetToDemo();
                  setSuccess('Restored the built-in demo dataset.');
                  setError(null);
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Restore demo data</span>
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 text-sm text-[#065F46]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="paste-json" className="block text-sm font-medium text-[#0F172A]">
              Or paste a JSON question array
            </label>
            <textarea
              id="paste-json"
              rows={5}
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              placeholder='[ { "id": "...", "subject": "Maths", ... } ]'
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
            <button
              type="button"
              disabled={!rawJson.trim()}
              onClick={() => parseAndApply(rawJson)}
              className="min-h-[40px] rounded-lg border border-[#1D4ED8] px-4 py-2 text-sm font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Validate &amp; load pasted JSON
            </button>
          </div>

          <div className="space-y-2 border-t border-[#E2E6EC] pt-4">
            <div className="text-sm font-medium text-[#0F172A]">Expected question schema</div>
            <pre className="thin-scroll overflow-x-auto rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 font-mono text-xs leading-relaxed text-[#334155]">
              {SAMPLE_SCHEMA}
            </pre>
            <p className="text-xs text-[#526071]">
              Imported questions are saved only in this browser&apos;s localStorage. Replace{' '}
              <code className="font-mono text-[#0F172A]">src/data/questions.json</code> directly to bundle a permanent dataset.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
