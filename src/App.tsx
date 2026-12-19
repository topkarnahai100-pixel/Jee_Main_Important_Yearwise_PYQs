import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarDays,
  FileCheck2,
  Layers,
  LayoutDashboard,
  Menu,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import demoQuestionsRaw from './data/questions.json';
import {
  ActiveTestState,
  MarkingScheme,
  PersistedData,
  Question,
  QuestionFilters,
  Subject,
  TestResult,
  ViewId,
} from './types';
import {
  createTestId,
  loadPersistedData,
  normalizeImportedQuestions,
  savePersistedData,
  updateMistakesFromResult,
} from './utils/storage';
import { evaluateTest, formatDuration } from './utils/testEngine';
import { DashboardView } from './components/DashboardView';
import { QuestionBankView } from './components/QuestionBankView';
import { ChapterWiseView } from './components/ChapterWiseView';
import { YearWiseView } from './components/YearWiseView';
import { CustomTestView } from './components/CustomTestView';
import { FullSyllabusView } from './components/FullSyllabusView';
import { BookmarksView } from './components/BookmarksView';
import { ResultsView } from './components/ResultsView';
import { TestEngineView } from './components/TestEngineView';
import { JsonImportModal } from './components/JsonImportModal';

const DEMO_QUESTIONS = demoQuestionsRaw as Question[];

interface NavItem {
  id: Exclude<ViewId, 'test'>;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'bank', label: 'Question Bank', shortLabel: 'Bank', icon: BookOpen },
  { id: 'chapters', label: 'Chapter-wise Practice', shortLabel: 'Chapters', icon: Layers },
  { id: 'years', label: 'Year-wise PYQs', shortLabel: 'Years', icon: CalendarDays },
  { id: 'custom', label: 'Create Custom Test', shortLabel: 'Custom', icon: SlidersHorizontal },
  { id: 'full', label: 'Full Syllabus Tests', shortLabel: 'Full Tests', icon: FileCheck2 },
  { id: 'bookmarks', label: 'Bookmarked Questions', shortLabel: 'Saved', icon: Bookmark },
  { id: 'results', label: 'My Results and Analysis', shortLabel: 'Results', icon: BarChart3 },
];

const EMPTY_FILTERS: QuestionFilters = {
  subject: 'All',
  chapters: [],
  years: [],
  types: [],
  date: '',
  session: '',
  search: '',
};

interface PendingTestStart {
  title: string;
  mode: ActiveTestState['mode'];
  questions: Question[];
  durationMinutes: number;
  scheme: MarkingScheme;
}

const BUNDLED_BANK_YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
const BUNDLED_BANK_SUBJECTS = ['chemistry', 'mathematics'] as const;

export default function App() {
  const [data, setData] = useState<PersistedData>(() => loadPersistedData());
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null);
  const [bankFilters, setBankFilters] = useState<QuestionFilters>(EMPTY_FILTERS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [pendingStart, setPendingStart] = useState<PendingTestStart | null>(null);
  const [bundledBankQuestions, setBundledBankQuestions] = useState<Question[] | null>(null);
  const [useDemoOverride, setUseDemoOverride] = useState(false);

  // Sync persisted state to localStorage
  useEffect(() => {
    savePersistedData(data);
  }, [data]);

  // Automatically load all extracted 2020–2026 Chemistry & Mathematics question banks by default
  useEffect(() => {
    let cancelled = false;
    const urls = BUNDLED_BANK_SUBJECTS.flatMap((subj) =>
      BUNDLED_BANK_YEARS.map((yr) => `/data/${yr}-${subj}-question-bank.json`)
    );
    Promise.allSettled(
      urls.map((url) => fetch(url).then((res) => (res.ok ? res.json() : null)))
    )
      .then((results) => {
        if (cancelled) return;
        const merged: Question[] = [];
        for (const r of results) {
          if (r.status === 'fulfilled' && r.value) {
            const normalized = normalizeImportedQuestions(r.value);
            if (normalized && normalized.length > 0) {
              merged.push(...normalized);
            }
          }
        }
        if (merged.length > 0) {
          setBundledBankQuestions(merged);
        }
      })
      .catch(() => {
        // Keep demo fallback if bundled JSON files are unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeQuestions = useMemo(() => {
    if (data.customQuestions && data.customQuestions.length > 0) {
      return data.customQuestions;
    }
    if (!useDemoOverride && bundledBankQuestions && bundledBankQuestions.length > 0) {
      return bundledBankQuestions;
    }
    return DEMO_QUESTIONS;
  }, [data.customQuestions, bundledBankQuestions, useDemoOverride]);

  const questionMap = useMemo(() => {
    const map: Record<string, Question> = {};
    for (const q of activeQuestions) {
      map[q.id] = q;
    }
    return map;
  }, [activeQuestions]);

  const isUsingCustom = Boolean(data.customQuestions && data.customQuestions.length > 0);
  const isUsingBundledBank = !isUsingCustom && !useDemoOverride && Boolean(bundledBankQuestions?.length);
  const bundledYearRange = useMemo(() => {
    if (!bundledBankQuestions || bundledBankQuestions.length === 0) return '';
    const yrs = Array.from(new Set(bundledBankQuestions.map((q) => q.year))).sort((a, b) => a - b);
    return yrs.length > 1 ? `${yrs[0]}–${yrs[yrs.length - 1]}` : `${yrs[0]}`;
  }, [bundledBankQuestions]);
  const bundledSubjectLabel = useMemo(() => {
    if (!bundledBankQuestions || bundledBankQuestions.length === 0) return '';
    const hasChem = bundledBankQuestions.some((q) => q.subject === 'Chemistry');
    const hasMaths = bundledBankQuestions.some((q) => q.subject === 'Maths');
    if (hasChem && hasMaths) return 'Chem + Maths';
    if (hasChem) return 'Chem PDF';
    return 'Maths PDF';
  }, [bundledBankQuestions]);
  const mistakesCount = Object.keys(data.mistakes).length;

  const navigate = (view: ViewId) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const commitStartTest = (payload: PendingTestStart) => {
    if (payload.questions.length === 0) return;
    // Deduplicate question IDs defensively
    const uniqueIds = Array.from(new Set(payload.questions.map((q) => q.id)));
    const durationSeconds = Math.max(60, Math.round(payload.durationMinutes * 60));

    const newTest: ActiveTestState = {
      testId: createTestId(),
      title: payload.title,
      mode: payload.mode,
      questionIds: uniqueIds,
      currentIndex: 0,
      answers: {},
      visitedIds: [uniqueIds[0]],
      markedIds: [],
      durationSeconds,
      remainingSeconds: durationSeconds,
      startedAt: new Date().toISOString(),
      markingScheme: payload.scheme,
    };

    setData((prev) => ({
      ...prev,
      activeTest: newTest,
      defaultMarkingScheme: payload.scheme,
    }));
    setPendingStart(null);
    setActiveView('test');
    window.scrollTo({ top: 0 });
  };

  const requestStartTest = (
    title: string,
    selectedQuestions: Question[],
    mode: ActiveTestState['mode'],
    durationMinutes?: number,
    scheme?: MarkingScheme
  ) => {
    if (selectedQuestions.length === 0) return;
    const payload: PendingTestStart = {
      title,
      mode,
      questions: selectedQuestions,
      durationMinutes: durationMinutes ?? Math.max(5, selectedQuestions.length * 2),
      scheme: scheme ?? data.defaultMarkingScheme,
    };
    if (data.activeTest) {
      setPendingStart(payload);
    } else {
      commitStartTest(payload);
    }
  };

  const handleToggleBookmark = (questionId: string) => {
    setData((prev) => {
      const exists = prev.bookmarks.includes(questionId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== questionId)
          : [...prev.bookmarks, questionId],
      };
    });
  };

  const handleRemoveMistake = (questionId: string) => {
    setData((prev) => {
      const nextMistakes = { ...prev.mistakes };
      delete nextMistakes[questionId];
      return { ...prev, mistakes: nextMistakes };
    });
  };

  const handleUpdateActiveTest = (updater: (prev: ActiveTestState) => ActiveTestState) => {
    setData((prev) => {
      if (!prev.activeTest) return prev;
      return {
        ...prev,
        activeTest: updater(prev.activeTest),
      };
    });
  };

  const handleSubmitTest = () => {
    if (!data.activeTest) return;
    const result = evaluateTest(data.activeTest, questionMap);
    setData((prev) => ({
      ...prev,
      activeTest: null,
      results: [result, ...prev.results],
      mistakes: updateMistakesFromResult(prev.mistakes, result),
    }));
    setSelectedResultId(result.resultId);
    setActiveView('results');
    window.scrollTo({ top: 0 });
  };

  const handleDeleteResult = (resultId: string) => {
    setData((prev) => {
      const nextResults = prev.results.filter((r) => r.resultId !== resultId);
      if (selectedResultId === resultId) {
        setSelectedResultId(nextResults[0]?.resultId ?? null);
      }
      return { ...prev, results: nextResults };
    });
  };

  const handleUpdateResultScheme = (resultId: string, nextResult: TestResult) => {
    setData((prev) => ({
      ...prev,
      results: prev.results.map((r) => (r.resultId === resultId ? nextResult : r)),
    }));
  };

  const handleBrowseChapter = (subject: Subject, chapter: string) => {
    setBankFilters({
      ...EMPTY_FILTERS,
      subject,
      chapters: [chapter],
    });
    navigate('bank');
  };

  const handleBrowseYear = (year: number, session?: string, date?: string) => {
    setBankFilters({
      ...EMPTY_FILTERS,
      years: [year],
      session: session ?? '',
      date: date ?? '',
    });
    navigate('bank');
  };

  const handleImportQuestions = (imported: Question[]) => {
    setUseDemoOverride(false);
    setData((prev) => ({
      ...prev,
      customQuestions: imported,
      activeTest: null,
    }));
    setBankFilters(EMPTY_FILTERS);
  };

  const handleResetToDemo = () => {
    setUseDemoOverride(true);
    setData((prev) => ({
      ...prev,
      customQuestions: null,
      activeTest: null,
    }));
    setBankFilters(EMPTY_FILTERS);
  };

  const handleStartMistakesTest = () => {
    const list = activeQuestions.filter((q) => Boolean(data.mistakes[q.id]));
    if (list.length === 0) return;
    requestStartTest('Mistakes Retry Test', list, 'mistakes');
  };

  // Dedicated distraction-free CBT exam mode when activeView === 'test'
  if (activeView === 'test' && data.activeTest) {
    return (
      <TestEngineView
        activeTest={data.activeTest}
        questionMap={questionMap}
        bookmarks={data.bookmarks}
        onToggleBookmark={handleToggleBookmark}
        onUpdateTest={handleUpdateActiveTest}
        onSubmitTest={handleSubmitTest}
        onExitToDashboard={() => navigate('dashboard')}
      />
    );
  }

  const currentNavItem = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  const renderSidebarLinks = (onAfterClick?: () => void) => (
    <nav className="space-y-1" aria-label="Primary navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              navigate(item.id);
              onAfterClick?.();
            }}
            className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap ${
              active
                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F7F9] text-[#0F172A]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#E2E6EC] lg:bg-white">
        <div className="sticky top-0 flex h-screen flex-col justify-between p-4">
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-2 pt-1 text-left font-[var(--font-display)] text-lg font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
            >
              JEE PYQ LAB
            </button>

            {renderSidebarLinks()}
          </div>

          <div className="space-y-3 border-t border-[#F1F5F9] pt-4">
            {data.activeTest && (
              <button
                type="button"
                onClick={() => navigate('test')}
                className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Play className="h-3.5 w-3.5 fill-white shrink-0" />
                  <span className="truncate">Resume Test</span>
                </span>
                <span className="font-mono tabular-nums shrink-0">
                  {formatDuration(data.activeTest.remainingSeconds)}
                </span>
              </button>
            )}
            <div className="px-2 text-xs text-[#64748B]">
              {isUsingCustom
                ? `Custom JSON (${activeQuestions.length} Qs)`
                : isUsingBundledBank
                ? `${bundledYearRange} ${bundledSubjectLabel} (${activeQuestions.length} Qs)`
                : 'Demo dataset (36 Qs)'}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile / Tablet Sticky Header (52px) */}
        <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between gap-4 border-b border-[#E2E6EC] bg-white/95 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="font-[var(--font-display)] text-base font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            JEE PYQ LAB
          </button>

          <span className="truncate text-xs font-medium text-[#526071]">
            {currentNavItem.shortLabel}
          </span>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#0F172A] hover:bg-[#F1F5F9]"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {/* Scrollable Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-10 lg:py-8 lg:pb-12">
          {activeView === 'dashboard' && (
            <DashboardView
              questions={activeQuestions}
              isUsingCustom={isUsingCustom || isUsingBundledBank}
              bookmarks={data.bookmarks}
              mistakesCount={mistakesCount}
              results={data.results}
              activeTest={data.activeTest}
              onNavigate={navigate}
              onOpenResult={(id) => {
                setSelectedResultId(id);
                navigate('results');
              }}
              onResumeTest={() => navigate('test')}
              onStartMistakesTest={handleStartMistakesTest}
              onOpenJsonModal={() => setJsonModalOpen(true)}
            />
          )}

          {activeView === 'bank' && (
            <QuestionBankView
              questions={activeQuestions}
              filters={bankFilters}
              onFiltersChange={setBankFilters}
              bookmarks={data.bookmarks}
              mistakes={data.mistakes}
              onToggleBookmark={handleToggleBookmark}
              onStartTest={(title, list) => requestStartTest(title, list, 'practice')}
              onOpenJsonModal={() => setJsonModalOpen(true)}
            />
          )}

          {activeView === 'chapters' && (
            <ChapterWiseView
              questions={activeQuestions}
              results={data.results}
              onStartChapterTest={(subject, chapter, list) =>
                requestStartTest(`${subject}: ${chapter}`, list, 'chapter')
              }
              onBrowseChapter={handleBrowseChapter}
            />
          )}

          {activeView === 'years' && (
            <YearWiseView
              questions={activeQuestions}
              onStartYearTest={(title, list) => requestStartTest(title, list, 'year')}
              onBrowseYear={handleBrowseYear}
            />
          )}

          {activeView === 'custom' && (
            <CustomTestView
              questions={activeQuestions}
              defaultMarkingScheme={data.defaultMarkingScheme}
              onStartCustomTest={(title, list, duration, scheme) =>
                requestStartTest(title, list, 'custom', duration, scheme)
              }
            />
          )}

          {activeView === 'full' && (
            <FullSyllabusView
              questions={activeQuestions}
              defaultMarkingScheme={data.defaultMarkingScheme}
              onStartFullTest={(title, list, duration, scheme) =>
                requestStartTest(title, list, 'full', duration, scheme)
              }
            />
          )}

          {activeView === 'bookmarks' && (
            <BookmarksView
              questions={activeQuestions}
              bookmarks={data.bookmarks}
              mistakes={data.mistakes}
              onToggleBookmark={handleToggleBookmark}
              onRemoveMistake={handleRemoveMistake}
              onStartTest={(title, list) => requestStartTest(title, list, 'practice')}
            />
          )}

          {activeView === 'results' && (
            <ResultsView
              results={data.results}
              selectedResultId={selectedResultId}
              onSelectResult={setSelectedResultId}
              onDeleteResult={handleDeleteResult}
              onUpdateResultScheme={handleUpdateResultScheme}
              questionMap={questionMap}
              bookmarks={data.bookmarks}
              onToggleBookmark={handleToggleBookmark}
              persistedData={data}
            />
          )}
        </main>
      </div>

      {/* Compact Mobile Bottom Tab Bar (56px, combined with 52px header = 108px < 15% cap) */}
      <nav
        aria-label="Quick mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-[56px] grid-cols-5 border-t border-[#E2E6EC] bg-white/95 backdrop-blur-md lg:hidden"
      >
        {(
          [
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'bank', label: 'Bank', icon: BookOpen },
            { id: 'custom', label: 'Custom', icon: SlidersHorizontal },
            { id: 'results', label: 'Results', icon: BarChart3 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-[#1D4ED8]' : 'text-[#526071]'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            ['chapters', 'years', 'full', 'bookmarks'].includes(activeView)
              ? 'text-[#1D4ED8]'
              : 'text-[#526071]'
          }`}
        >
          <Menu className="h-[19px] w-[19px]" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Full Navigation Drawer (All 8 Items) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Full navigation menu"
        >
          <div className="flex h-full w-full max-w-xs flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-3.5">
              <span className="font-[var(--font-display)] text-base font-extrabold text-[#0F172A]">
                JEE PYQ LAB
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#526071] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="thin-scroll flex-1 overflow-y-auto p-3">
              {renderSidebarLinks(() => setMobileMenuOpen(false))}
            </div>
            {data.activeTest && (
              <div className="border-t border-[#E2E6EC] p-4">
                <button
                  type="button"
                  onClick={() => navigate('test')}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-lg bg-[#1D4ED8] px-4 text-xs font-semibold text-white"
                >
                  <span>Resume Saved Test</span>
                  <span className="font-mono tabular-nums">
                    {formatDuration(data.activeTest.remainingSeconds)}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Overwrite In-Progress Test Confirmation Modal */}
      {pendingStart && data.activeTest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="overwrite-test-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2E6EC] bg-white p-6 shadow-xl space-y-4">
            <h2 id="overwrite-test-title" className="text-lg font-semibold text-[#0F172A]">
              Replace in-progress test?
            </h2>
            <p className="text-sm text-[#526071]">
              You already have an unfinished test (<strong className="text-[#0F172A]">{data.activeTest.title}</strong>,{' '}
              <span className="font-mono tabular-nums">{formatDuration(data.activeTest.remainingSeconds)}</span> left). Starting{' '}
              <strong className="text-[#0F172A]">{pendingStart.title}</strong> will discard the saved attempt.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPendingStart(null);
                  navigate('test');
                }}
                className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Resume Saved
              </button>
              <button
                type="button"
                onClick={() => setPendingStart(null)}
                className="min-h-[40px] rounded-lg border border-[#E2E6EC] bg-white px-4 py-2 text-xs font-medium text-[#526071]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => commitStartTest(pendingStart)}
                className="min-h-[40px] rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                Start New Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JSON Question Data Manager Modal */}
      <JsonImportModal
        isOpen={jsonModalOpen}
        onClose={() => setJsonModalOpen(false)}
        isUsingCustom={isUsingCustom || isUsingBundledBank}
        questionCount={activeQuestions.length}
        currentQuestions={activeQuestions}
        onImport={handleImportQuestions}
        onResetToDemo={handleResetToDemo}
      />
    </div>
  );
}
