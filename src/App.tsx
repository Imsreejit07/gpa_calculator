import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Moon, Printer, ShieldCheck, Sun, X } from 'lucide-react';
import {
  GradeDefinition,
  HistoricalSemesterRecord,
  SavedScenario,
  SubjectRecord,
  WorkspaceState,
} from './types/academic';
import {
  buildSubjectsForSemester,
  DEFAULT_GRADE_SCALE,
  getCurriculumPriorCredits,
} from './data/curriculum';
import {
  clampMinMaxBounds,
  computeExactDistribution,
  computeScenarioMetrics,
  validateSubjects,
} from './engine/calculator';
import {
  isLocalStorageOptedIn,
  loadOptedInState,
  optInAndSaveState,
  revokeOptInAndEraseAll,
  saveOptedInState,
} from './utils/storageAndExport';
import { CalculatorWorkspace } from './components/CalculatorWorkspace';
import { ScenarioSimulator } from './components/ScenarioSimulator';
import { AcademicHistory } from './components/AcademicHistory';
import { GradingAndExport } from './components/GradingAndExport';
import { PrintReport } from './components/PrintReport';

type WorkspaceTab = 'calculator' | 'simulator' | 'history' | 'settings';

function createInitialState(): WorkspaceState {
  const optedInSaved = loadOptedInState();
  if (optedInSaved) {
    return {
      ...optedInSaved,
      targetFinalCgpa: optedInSaved.targetFinalCgpa ?? null,
      remainingCreditsOverride: optedInSaved.remainingCreditsOverride ?? null,
    };
  }

  return {
    semesterNumber: 1,
    previousCgpa: null,
    previousCredits: null,
    targetFinalCgpa: null,
    remainingCreditsOverride: null,
    curriculumMode: 'preset',
    sem3UseOfficial23: false,
    gradeScale: DEFAULT_GRADE_SCALE,
    minPassingPercent: null,
    institutionRuleNote:
      'Default 10-point grading scale loaded. Confirm grade cutoffs and credit rules against the official IIIT-NR academic ordinance.',
    subjects: buildSubjectsForSemester(1),
    history: Array.from({ length: 8 }, (_, idx) => ({
      semester: idx + 1,
      officialSgpa: null,
      officialCgpa: null,
      semesterCredits: null,
      cumulativeCredits: null,
      notes: '',
      subjectGrades: [],
    })),
    savedScenarios: [],
  };
}

export default function App() {
  const [state, setState] = useState<WorkspaceState>(createInitialState);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('calculator');
  const [isDark, setIsDark] = useState<boolean>(false);
  const [optedIn, setOptedIn] = useState<boolean>(() => isLocalStorageOptedIn());
  const [showPrivacyPrompt, setShowPrivacyPrompt] = useState<boolean>(() => !isLocalStorageOptedIn());

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    if (optedIn) {
      saveOptedInState(state);
    }
  }, [state, optedIn]);

  const effectivePreviousCredits = useMemo(() => {
    if (state.semesterNumber === 1) return 0;
    if (state.previousCredits !== null && state.previousCredits > 0) {
      return state.previousCredits;
    }
    return getCurriculumPriorCredits(state.semesterNumber, {
      sem3UseOfficial23: state.sem3UseOfficial23,
    });
  }, [state.semesterNumber, state.previousCredits, state.sem3UseOfficial23]);

  const likelyScenario = useMemo(
    () =>
      computeScenarioMetrics(
        state.subjects,
        state.gradeScale,
        state.semesterNumber,
        state.previousCgpa,
        effectivePreviousCredits,
        'likely'
      ),
    [state.subjects, state.gradeScale, state.semesterNumber, state.previousCgpa, effectivePreviousCredits]
  );

  const minScenario = useMemo(
    () =>
      computeScenarioMetrics(
        state.subjects,
        state.gradeScale,
        state.semesterNumber,
        state.previousCgpa,
        effectivePreviousCredits,
        'min'
      ),
    [state.subjects, state.gradeScale, state.semesterNumber, state.previousCgpa, effectivePreviousCredits]
  );

  const maxScenario = useMemo(
    () =>
      computeScenarioMetrics(
        state.subjects,
        state.gradeScale,
        state.semesterNumber,
        state.previousCgpa,
        effectivePreviousCredits,
        'max'
      ),
    [state.subjects, state.gradeScale, state.semesterNumber, state.previousCgpa, effectivePreviousCredits]
  );

  const distribution = useMemo(
    () =>
      computeExactDistribution(
        state.subjects,
        state.gradeScale,
        state.semesterNumber,
        state.previousCgpa,
        effectivePreviousCredits
      ),
    [state.subjects, state.gradeScale, state.semesterNumber, state.previousCgpa, effectivePreviousCredits]
  );

  const validationIssues = useMemo(
    () => validateSubjects(state.subjects, state.gradeScale),
    [state.subjects, state.gradeScale]
  );

  const handleSelectSemester = (sem: number, forcePreset = false) => {
    setState((prev) => {
      const shouldReloadSubjects = forcePreset || prev.curriculumMode === 'preset' || prev.semesterNumber !== sem;
      const nextSubjects = shouldReloadSubjects
        ? buildSubjectsForSemester(sem, {
            sem3UseOfficial23: sem === 3 ? prev.sem3UseOfficial23 : false,
          })
        : prev.subjects;

      return {
        ...prev,
        semesterNumber: sem,
        curriculumMode: forcePreset ? 'preset' : prev.curriculumMode,
        previousCgpa: sem === 1 ? null : prev.previousCgpa,
        previousCredits: null,
        remainingCreditsOverride: null,
        subjects: nextSubjects,
      };
    });
  };

  const handleToggleSem3Official = (useOfficial23: boolean) => {
    setState((prev) => ({
      ...prev,
      sem3UseOfficial23: useOfficial23,
      subjects:
        prev.semesterNumber === 3
          ? buildSubjectsForSemester(3, { sem3UseOfficial23: useOfficial23 })
          : prev.subjects,
    }));
  };

  const handleUpdateSubject = (updated: SubjectRecord) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const handleAddSubject = () => {
    const newSub: SubjectRecord = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: 'Custom Elective / Course',
      code: 'EC-L-xx-E',
      type: 'Custom',
      credits: 3,
      isCustom: true,
      minGradeLabel: 'B',
      likelyGradeLabel: 'A',
      maxGradeLabel: 'A+',
      actualGradeLabel: null,
      gradeProbabilities: null,
      assessments: [],
    };
    setState((prev) => ({
      ...prev,
      curriculumMode: 'custom',
      subjects: [...prev.subjects, newSub],
    }));
  };

  const handleRemoveSubject = (subjectId: string) => {
    setState((prev) => ({
      ...prev,
      curriculumMode: 'custom',
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
    }));
  };

  const handleUpdateHistoryRecord = (
    semester: number,
    patch: Partial<HistoricalSemesterRecord>
  ) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((h) => (h.semester === semester ? { ...h, ...patch } : h)),
    }));
  };

  const handleSyncPriorToCalculator = (semester: number, cgpa: number, credits: number) => {
    setState((prev) => ({
      ...prev,
      semesterNumber: semester,
      previousCgpa: cgpa,
      previousCredits: credits,
    }));
    setActiveTab('calculator');
  };

  const handleLockGradesInCalculator = (gradeMap: Record<string, string>) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        const g = gradeMap[s.id];
        if (!g) return s;
        const clamped = clampMinMaxBounds(g, g, prev.gradeScale);
        return { ...s, ...clamped, actualGradeLabel: null };
      }),
    }));
    setActiveTab('calculator');
  };

  const handleSaveScenario = (scenario: SavedScenario) => {
    setState((prev) => ({
      ...prev,
      savedScenarios: [scenario, ...prev.savedScenarios],
    }));
  };

  const handleDeleteScenario = (scenarioId: string) => {
    setState((prev) => ({
      ...prev,
      savedScenarios: prev.savedScenarios.filter((s) => s.id !== scenarioId),
    }));
  };

  const handleUpdateGradeScale = (nextScale: GradeDefinition[]) => {
    setState((prev) => ({
      ...prev,
      gradeScale: nextScale,
    }));
  };

  const handleToggleLocalStorageOptIn = (enable: boolean) => {
    if (enable) {
      optInAndSaveState(state);
      setOptedIn(true);
      setShowPrivacyPrompt(false);
    } else {
      revokeOptInAndEraseAll();
      setOptedIn(false);
    }
  };

  const handleEraseAllSavedData = () => {
    revokeOptInAndEraseAll();
    setOptedIn(false);
    setShowPrivacyPrompt(false);
    setState(createInitialState());
  };

  const handleResetAll = () => {
    const fresh: WorkspaceState = {
      semesterNumber: 1,
      previousCgpa: null,
      previousCredits: null,
      targetFinalCgpa: null,
      remainingCreditsOverride: null,
      curriculumMode: 'preset',
      sem3UseOfficial23: false,
      gradeScale: DEFAULT_GRADE_SCALE,
      minPassingPercent: null,
      institutionRuleNote:
        'Default 10-point grading scale loaded. Confirm grade cutoffs and credit rules against the official IIIT-NR academic ordinance.',
      subjects: buildSubjectsForSemester(1),
      history: Array.from({ length: 8 }, (_, idx) => ({
        semester: idx + 1,
        officialSgpa: null,
        officialCgpa: null,
        semesterCredits: null,
        cumulativeCredits: null,
        notes: '',
        subjectGrades: [],
      })),
      savedScenarios: [],
    };
    setState(fresh);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
        {/* Three-Zone Top Bar */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              IIIT-NR ECE Analytics
            </span>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Workspace sections">
              {(
                [
                  { id: 'calculator', label: 'Calculator' },
                  { id: 'simulator', label: 'Simulator' },
                  { id: 'history', label: 'History' },
                  { id: 'settings', label: 'Grading & Export' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-orange-600 text-orange-700 dark:text-orange-400'
                        : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Export PDF
              </button>
            </div>
          </div>

          {/* Mobile Tab Strip */}
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: 'calculator', label: 'Calculator' },
                { id: 'simulator', label: 'Simulator' },
                { id: 'history', label: 'History' },
                { id: 'settings', label: 'Grading & Export' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Main Content */}
        <main className="no-print flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          <AnimatePresence>
            {showPrivacyPrompt && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    <strong>Local-Only Mode Active:</strong> Calculations happen strictly on your device with zero server transmission. Browser storage is off by default.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleLocalStorageOptIn(true)}
                    className="px-3 py-1.5 rounded-md bg-orange-600 text-white font-medium hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Enable Opt-In Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrivacyPrompt(false)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label="Dismiss privacy notice"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'calculator' && (
                <CalculatorWorkspace
                  state={state}
                  effectivePreviousCredits={effectivePreviousCredits}
                  likelyScenario={likelyScenario}
                  minScenario={minScenario}
                  maxScenario={maxScenario}
                  distribution={distribution}
                  validationIssues={validationIssues}
                  onSelectSemester={handleSelectSemester}
                  onToggleSem3Official={handleToggleSem3Official}
                  onSetCurriculumMode={(mode) => setState((prev) => ({ ...prev, curriculumMode: mode }))}
                  onUpdatePreviousCgpa={(cgpa) =>
                    setState((prev) => ({ ...prev, previousCgpa: cgpa }))
                  }
                  onUpdatePreviousCreditsOverride={(credits) =>
                    setState((prev) => ({ ...prev, previousCredits: credits }))
                  }
                  onUpdateTargetCgpa={(targetFinalCgpa) =>
                    setState((prev) => ({ ...prev, targetFinalCgpa }))
                  }
                  onUpdateRemainingCreditsOverride={(remainingCreditsOverride) =>
                    setState((prev) => ({ ...prev, remainingCreditsOverride }))
                  }
                  onUpdateSubject={handleUpdateSubject}
                  onAddSubject={handleAddSubject}
                  onRemoveSubject={handleRemoveSubject}
                />
              )}

              {activeTab === 'simulator' && (
                <ScenarioSimulator
                  state={state}
                  effectivePreviousCredits={effectivePreviousCredits}
                  distribution={distribution}
                  onSaveScenario={handleSaveScenario}
                  onDeleteScenario={handleDeleteScenario}
                  onLockGradesInCalculator={handleLockGradesInCalculator}
                />
              )}

              {activeTab === 'history' && (
                <AcademicHistory
                  state={state}
                  onUpdateHistoryRecord={handleUpdateHistoryRecord}
                  onSyncPriorToCalculator={handleSyncPriorToCalculator}
                />
              )}

              {activeTab === 'settings' && (
                <GradingAndExport
                  state={state}
                  effectivePreviousCredits={effectivePreviousCredits}
                  likelyScenario={likelyScenario}
                  distribution={distribution}
                  isLocalStorageOptedIn={optedIn}
                  onUpdateGradeScale={handleUpdateGradeScale}
                  onUpdateRules={(minPassingPercent, institutionRuleNote) =>
                    setState((prev) => ({ ...prev, minPassingPercent, institutionRuleNote }))
                  }
                  onImportState={(imported) =>
                    setState({
                      ...imported,
                      targetFinalCgpa: imported.targetFinalCgpa ?? null,
                      remainingCreditsOverride: imported.remainingCreditsOverride ?? null,
                    })
                  }
                  onResetAll={handleResetAll}
                  onToggleLocalStorageOptIn={handleToggleLocalStorageOptIn}
                  onEraseAllSavedData={handleEraseAllSavedData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <PrintReport
          state={state}
          effectivePreviousCredits={effectivePreviousCredits}
          likelyScenario={likelyScenario}
          distribution={distribution}
        />

        <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              IIIT Naya Raipur B.Tech ECE Curriculum (Effective July 2025) · Local-only academic analytics
            </span>
            <span>
              {optedIn ? 'Opt-in device storage enabled' : 'Memory-only session (no local storage written)'}
            </span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
