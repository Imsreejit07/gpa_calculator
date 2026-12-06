import React, { useMemo, useState } from 'react';
import { BookmarkPlus, RotateCcw, Trash2, TrendingUp } from 'lucide-react';
import {
  ExactDistributionResult,
  SavedScenario,
  WorkspaceState,
} from '../types/academic';
import {
  computeScenarioMetrics,
  computeSensitivityAnalysis,
  sortGradeScaleDesc,
} from '../engine/calculator';

interface ScenarioSimulatorProps {
  state: WorkspaceState;
  effectivePreviousCredits: number;
  distribution: ExactDistributionResult;
  onSaveScenario: (scenario: SavedScenario) => void;
  onDeleteScenario: (scenarioId: string) => void;
  onLockGradesInCalculator: (gradeMap: Record<string, string>) => void;
}

export const ScenarioSimulator: React.FC<ScenarioSimulatorProps> = ({
  state,
  effectivePreviousCredits,
  distribution,
  onSaveScenario,
  onDeleteScenario,
  onLockGradesInCalculator,
}) => {
  const [sandboxGrades, setSandboxGrades] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    state.subjects.forEach((s) => {
      init[s.id] = s.maxGradeLabel;
    });
    return init;
  });
  const [scenarioName, setScenarioName] = useState('');

  const sortedGradesDesc = sortGradeScaleDesc(state.gradeScale);

  const effectiveSandboxMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of state.subjects) {
      map[s.id] = sandboxGrades[s.id] ?? s.maxGradeLabel;
    }
    return map;
  }, [state.subjects, sandboxGrades]);

  const sandboxCalc = useMemo(
    () =>
      computeScenarioMetrics(
        state.subjects,
        state.gradeScale,
        state.semesterNumber,
        state.previousCgpa,
        effectivePreviousCredits,
        'likely',
        effectiveSandboxMap
      ),
    [state.subjects, state.gradeScale, state.semesterNumber, state.previousCgpa, effectivePreviousCredits, effectiveSandboxMap]
  );

  const sensitivity = useMemo(
    () =>
      computeSensitivityAnalysis(
        state.subjects,
        state.gradeScale,
        state.semesterNumber,
        state.previousCgpa,
        effectivePreviousCredits,
        effectiveSandboxMap
      ),
    [state.subjects, state.gradeScale, state.semesterNumber, state.previousCgpa, effectivePreviousCredits, effectiveSandboxMap]
  );

  const sgpaVsMedian = sandboxCalc.sgpa - distribution.medianSgpa;
  const cgpaVsMedian =
    sandboxCalc.updatedCgpa !== null && distribution.medianCgpa !== null
      ? sandboxCalc.updatedCgpa - distribution.medianCgpa
      : null;

  const applyPresetMode = (mode: 'min' | 'max') => {
    const next: Record<string, string> = {};
    for (const s of state.subjects) {
      next[s.id] = mode === 'min' ? s.minGradeLabel : s.maxGradeLabel;
    }
    setSandboxGrades(next);
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = scenarioName.trim() || `Scenario ${state.savedScenarios.length + 1}`;
    onSaveScenario({
      id: `scen-${Date.now()}`,
      name: trimmed,
      createdAt: new Date().toLocaleDateString(),
      semesterNumber: state.semesterNumber,
      subjectGrades: { ...effectiveSandboxMap },
      sgpa: sandboxCalc.sgpa,
      updatedCgpa: sandboxCalc.updatedCgpa,
    });
    setScenarioName('');
  };

  const handleLoadSnapshot = (scen: SavedScenario) => {
    setSandboxGrades({ ...scen.subjectGrades });
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Interactive Grade Scenario Simulator — Semester {state.semesterNumber}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Test individual grade combinations (e.g., A vs B+), compare against your Minimum, Median, and Maximum envelope, and measure high-leverage subjects.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPresetMode('min')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Load Minimum
            </button>
            <button
              type="button"
              onClick={() => applyPresetMode('max')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Load Maximum
            </button>
            <button
              type="button"
              onClick={() => onLockGradesInCalculator(effectiveSandboxMap)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 text-xs font-medium text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Lock Scenario in Calculator
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="rounded-lg border border-orange-200 dark:border-orange-900/70 p-3.5">
            <div className="text-xs text-orange-700 dark:text-orange-400 font-medium">Simulated SGPA</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-orange-700 dark:text-orange-400">
              {sandboxCalc.sgpa.toFixed(2)}
            </div>
            <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {sgpaVsMedian >= 0 ? '+' : ''}
              {sgpaVsMedian.toFixed(3)} vs median
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Simulated Updated CGPA</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {sandboxCalc.updatedCgpa !== null ? sandboxCalc.updatedCgpa.toFixed(2) : '—'}
            </div>
            <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {cgpaVsMedian !== null ? `${cgpaVsMedian >= 0 ? '+' : ''}${cgpaVsMedian.toFixed(3)} vs median` : 'Requires prior CGPA'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Minimum</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-800 dark:text-slate-200">
              {distribution.minSgpa.toFixed(2)} SGPA
            </div>
            <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              CGPA {distribution.minCgpa !== null ? distribution.minCgpa.toFixed(2) : '—'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Exact Median</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-800 dark:text-slate-200">
              {distribution.medianSgpa.toFixed(2)} SGPA
            </div>
            <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              CGPA {distribution.medianCgpa !== null ? distribution.medianCgpa.toFixed(2) : '—'}
            </div>
          </div>

          <div className="col-span-2 lg:col-span-1 rounded-lg border border-slate-200 dark:border-slate-800 p-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Maximum</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {distribution.maxSgpa.toFixed(2)} SGPA
            </div>
            <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              CGPA {distribution.maxCgpa !== null ? distribution.maxCgpa.toFixed(2) : '—'}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Subject Grade Matrix
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {sandboxCalc.weightedPoints.toFixed(1)} / {sandboxCalc.totalCredits} cr
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.subjects.map((subject) => {
              const selectedGrade = effectiveSandboxMap[subject.id];
              return (
                <div key={subject.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {subject.name}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {subject.credits} cr · Range: {subject.minGradeLabel}–{subject.maxGradeLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {sortedGradesDesc.map((g) => {
                      const active = selectedGrade === g.label;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() =>
                            setSandboxGrades((prev) => ({ ...prev, [subject.id]: g.label }))
                          }
                          className={`px-2.5 py-1 rounded-md font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-orange-600 text-white'
                              : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-orange-600 dark:text-orange-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Highest-Impact Subjects (+1 Grade Step)
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ranked by immediate SGPA & CGPA gain if you improve each course by one grade level from its simulated grade.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-2">Subject</th>
                    <th className="py-2 px-2 text-right">Step</th>
                    <th className="py-2 px-2 text-right">SGPA +</th>
                    <th className="py-2 pl-2 text-right">B+ vs A</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sensitivity.map((item) => (
                    <tr key={item.subjectId}>
                      <td className="py-2 pr-2 font-medium text-slate-800 dark:text-slate-200 max-w-[160px] truncate">
                        {item.name}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {item.nextGrade ? `${item.currentGrade}→${item.nextGrade}` : 'Max'}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        +{item.sgpaDeltaNext.toFixed(3)}
                      </td>
                      <td className="py-2 pl-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        +{item.sgpaDeltaBPlusToA.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Saved Scenarios
            </h2>
            <form onSubmit={handleSaveSnapshot} className="flex gap-2">
              <input
                type="text"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                placeholder="e.g., Target 8.5+ SGPA"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Save
              </button>
            </form>

            {state.savedScenarios.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save custom scenarios to compare combinations side by side.
              </p>
            ) : (
              <div className="space-y-2">
                {state.savedScenarios.map((scen) => (
                  <div
                    key={scen.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {scen.name}
                      </div>
                      <div className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        Sem {scen.semesterNumber} · SGPA {scen.sgpa.toFixed(2)} · CGPA{' '}
                        {scen.updatedCgpa !== null ? scen.updatedCgpa.toFixed(2) : '—'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadSnapshot(scen)}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteScenario(scen.id)}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        aria-label={`Delete ${scen.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
