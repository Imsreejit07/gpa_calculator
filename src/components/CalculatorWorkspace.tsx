import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  ClipboardList,
  Info,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ExactDistributionResult,
  ScenarioCalculation,
  SubjectRecord,
  SubjectValidationIssue,
  WorkspaceState,
} from '../types/academic';
import { getCurriculumPriorCredits, getSemesterPreset } from '../data/curriculum';
import {
  clampMinMaxBounds,
  computeAssessmentRollup,
  getGradePoints,
  sortGradeScaleDesc,
  validatePreviousRecord,
} from '../engine/calculator';
import { getSgpaFunnyPhrase } from '../utils/funnyPhrases';
import { AnalyticsCharts } from './AnalyticsCharts';
import { AssessmentDrawer } from './AssessmentDrawer';
import { TargetCgpaPlanner } from './TargetCgpaPlanner';

interface CalculatorWorkspaceProps {
  state: WorkspaceState;
  effectivePreviousCredits: number;
  likelyScenario: ScenarioCalculation;
  minScenario: ScenarioCalculation;
  maxScenario: ScenarioCalculation;
  distribution: ExactDistributionResult;
  validationIssues: SubjectValidationIssue[];
  onSelectSemester: (sem: number, forcePreset?: boolean) => void;
  onToggleSem3Official: (useOfficial23: boolean) => void;
  onSetCurriculumMode: (mode: 'preset' | 'custom') => void;
  onUpdatePreviousCgpa: (cgpa: number | null) => void;
  onUpdatePreviousCreditsOverride: (credits: number | null) => void;
  onUpdateTargetCgpa: (cgpa: number | null) => void;
  onUpdateRemainingCreditsOverride: (credits: number | null) => void;
  onUpdateSubject: (updated: SubjectRecord) => void;
  onAddSubject: () => void;
  onRemoveSubject: (subjectId: string) => void;
}

export const CalculatorWorkspace: React.FC<CalculatorWorkspaceProps> = ({
  state,
  effectivePreviousCredits,
  likelyScenario,
  distribution,
  validationIssues,
  onSelectSemester,
  onToggleSem3Official,
  onSetCurriculumMode,
  onUpdatePreviousCgpa,
  onUpdatePreviousCreditsOverride,
  onUpdateTargetCgpa,
  onUpdateRemainingCreditsOverride,
  onUpdateSubject,
  onAddSubject,
  onRemoveSubject,
}) => {
  const [activeDrawerSubjectId, setActiveDrawerSubjectId] = useState<string | null>(null);
  const [showPriorCreditOverride, setShowPriorCreditOverride] = useState(false);

  const preset = getSemesterPreset(state.semesterNumber);
  const derivedCurriculumCredits = getCurriculumPriorCredits(state.semesterNumber, {
    sem3UseOfficial23: state.sem3UseOfficial23,
  });
  const sortedGradesDesc = sortGradeScaleDesc(state.gradeScale);
  const prevValidation = validatePreviousRecord(
    state.semesterNumber,
    state.previousCgpa,
    effectivePreviousCredits
  );

  const activeTotalCredits = likelyScenario.totalCredits;
  const referenceCredits =
    state.semesterNumber === 3 && state.sem3UseOfficial23 && preset.officialReferenceCredits
      ? preset.officialReferenceCredits
      : preset.listedCredits;
  const creditDiffersFromPreset = Math.abs(activeTotalCredits - referenceCredits) > 0.001;
  const allLocked =
    state.subjects.length > 0 && state.subjects.every((s) => s.minGradeLabel === s.maxGradeLabel);

  const drawerSubject = state.subjects.find((s) => s.id === activeDrawerSubjectId) ?? null;

  const handleMinMaxChange = (
    subject: SubjectRecord,
    field: 'minGradeLabel' | 'maxGradeLabel',
    value: string
  ) => {
    const nextMin = field === 'minGradeLabel' ? value : subject.minGradeLabel;
    const nextMax = field === 'maxGradeLabel' ? value : subject.maxGradeLabel;
    const clamped = clampMinMaxBounds(nextMin, nextMax, state.gradeScale);
    onUpdateSubject({
      ...subject,
      ...clamped,
      actualGradeLabel: null,
    });
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Semester Selection & Official Prior CGPA (Prior Credits Auto-Derived from PDF) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Semester {state.semesterNumber} SGPA & Updated CGPA Calculator
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              IIIT Naya Raipur · B.Tech ECE (July 2025 Curriculum) · All calculations run locally in your browser
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onSetCurriculumMode('preset')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                state.curriculumMode === 'preset'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Curriculum Preset
            </button>
            <button
              type="button"
              onClick={() => onSetCurriculumMode('custom')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                state.curriculumMode === 'custom'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Custom Semester
            </button>
          </div>
        </div>

        {/* Universal 8-Semester Switcher */}
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
            Select Active Semester (1–8)
          </label>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
              const isSelected = state.semesterNumber === sem;
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => onSelectSemester(sem)}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    isSelected
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  Sem {sem}
                </button>
              );
            })}
          </div>
        </div>

        {/* Prior Official CGPA + Curriculum-Derived Credits */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {state.semesterNumber === 1
                ? 'Previous Official CGPA (Semester 1)'
                : `Official CGPA after Semester ${state.semesterNumber - 1}`}
            </label>
            {state.semesterNumber === 1 ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-500 dark:text-slate-400">
                Not required for Semester 1
              </div>
            ) : (
              <input
                type="number"
                min={0}
                max={10}
                step="0.01"
                placeholder="e.g., 7.95"
                value={state.previousCgpa ?? ''}
                onChange={(e) =>
                  onUpdatePreviousCgpa(e.target.value === '' ? null : Number(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600"
              />
            )}
          </div>

          <div className="md:col-span-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Curriculum Prior Credits (Sem 1–{Math.max(1, state.semesterNumber - 1)})
              </label>
              {state.semesterNumber > 1 && (
                <button
                  type="button"
                  onClick={() => setShowPriorCreditOverride((v) => !v)}
                  className="text-[11px] font-medium text-orange-700 dark:text-orange-400 hover:underline"
                >
                  {showPriorCreditOverride ? 'Hide override' : 'Override'}
                </button>
              )}
            </div>

            {showPriorCreditOverride && state.semesterNumber > 1 ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  value={state.previousCredits ?? derivedCurriculumCredits}
                  onChange={(e) =>
                    onUpdatePreviousCreditsOverride(
                      e.target.value === '' ? null : Number(e.target.value)
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600"
                />
                {state.previousCredits !== null && (
                  <button
                    type="button"
                    onClick={() => onUpdatePreviousCreditsOverride(null)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0"
                  >
                    Use {derivedCurriculumCredits}
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400 text-xs">
                  {state.semesterNumber === 1
                    ? 'Starting semester'
                    : state.previousCredits !== null
                      ? 'Custom override'
                      : 'Auto from PDF curriculum'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {effectivePreviousCredits} cr
                </span>
              </div>
            )}
          </div>

          <div className="md:col-span-3 flex flex-col justify-end">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
              <span>Sem {state.semesterNumber} Credits</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {activeTotalCredits} cr
              </span>
            </div>
          </div>
        </div>

        {/* Validation error for Sem 2–8 previous CGPA */}
        {!prevValidation.isValid && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              {prevValidation.errors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          </div>
        )}

        {/* Semester 3 Override Toggle & Info */}
        {state.semesterNumber === 3 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 p-3.5 text-xs text-slate-700 dark:text-slate-200">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {state.sem3UseOfficial23
                    ? 'Viewing Official July 2025 PDF Reference (23 Credits)'
                    : 'Customized Semester 3 Active (22 Credits Default)'}
                </p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">{preset.customNote}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleSem3Official(!state.sem3UseOfficial23)}
              className="px-3 py-1.5 rounded-lg border border-orange-300 dark:border-orange-800 bg-white dark:bg-slate-900 text-xs font-medium text-orange-700 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {state.sem3UseOfficial23 ? 'Switch to Customized 22 cr' : 'Compare Official 23 cr'}
            </button>
          </div>
        )}

        {/* Discrepancy & Custom Notes for Sem 5, 6, 7, 8 */}
        {state.semesterNumber !== 3 && (preset.discrepancyNote || preset.customNote) && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {preset.discrepancyNote
                  ? `Curriculum Credit Discrepancy (${preset.headingCredits} heading vs ${preset.listedCredits} listed)`
                  : 'Curriculum Note'}
              </p>
              <p className="mt-0.5">{preset.discrepancyNote ?? preset.customNote}</p>
            </div>
          </div>
        )}

        {/* Warning if user's registered credits differ from reference */}
        {creditDiffersFromPreset && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              Your registered total ({activeTotalCredits} credits) differs from the preset table ({referenceCredits} credits). All SGPA/CGPA results accurately use your confirmed {activeTotalCredits} credits.
            </span>
          </div>
        )}
      </section>

      {/* Section 2: Registered Courses & Grade Estimates (INSERTED BEFORE PERFORMANCE SUMMARY) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Registered Courses & Grade Estimates
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Set Minimum and Maximum expected grades per course (set Min = Max for a confirmed grade). All possible combinations are calculated below.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectSemester(state.semesterNumber, true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reload Preset
            </button>
            <button
              type="button"
              onClick={onAddSubject}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Subject
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 min-w-[240px]">Subject</th>
                <th className="py-3 px-2 text-right w-20">Credits</th>
                <th className="py-3 px-2 w-28">Minimum Grade</th>
                <th className="py-3 px-2 w-28">Maximum Grade</th>
                <th className="py-3 px-3 text-right w-28">Weighted Span</th>
                <th className="py-3 px-3 w-36">Assessments</th>
                <th className="py-3 px-3 text-right w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {state.subjects.map((subject) => {
                const minWp = subject.credits * getGradePoints(subject.minGradeLabel, state.gradeScale);
                const maxWp = subject.credits * getGradePoints(subject.maxGradeLabel, state.gradeScale);
                const rollup = computeAssessmentRollup(subject, state.gradeScale);
                const isLocked = subject.minGradeLabel === subject.maxGradeLabel;

                return (
                  <tr
                    key={subject.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={subject.name}
                        onChange={(e) => onUpdateSubject({ ...subject, name: e.target.value })}
                        aria-label="Subject name"
                        className="w-full bg-transparent font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-orange-600 rounded px-1.5 py-1 -ml-1.5"
                      />
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 px-1.5 -ml-1.5">
                        {subject.code} · {subject.type}
                        {isLocked ? ' · Confirmed / Fixed Grade' : ' · Range Active'}
                      </div>
                    </td>

                    <td className="py-2.5 px-2 text-right">
                      <input
                        type="number"
                        min={0.5}
                        step="0.5"
                        value={subject.credits}
                        aria-label={`Credits for ${subject.name}`}
                        onChange={(e) =>
                          onUpdateSubject({
                            ...subject,
                            credits: e.target.value === '' ? 0 : Number(e.target.value),
                          })
                        }
                        className="w-16 text-right rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </td>

                    <td className="py-2.5 px-2">
                      <select
                        value={subject.minGradeLabel}
                        aria-label={`Minimum grade for ${subject.name}`}
                        onChange={(e) => handleMinMaxChange(subject, 'minGradeLabel', e.target.value)}
                        className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-orange-600"
                      >
                        {sortedGradesDesc.map((g) => (
                          <option key={g.id} value={g.label}>
                            {g.label} ({g.points})
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-2.5 px-2">
                      <select
                        value={subject.maxGradeLabel}
                        aria-label={`Maximum grade for ${subject.name}`}
                        onChange={(e) => handleMinMaxChange(subject, 'maxGradeLabel', e.target.value)}
                        className="w-full rounded-md border border-orange-300 dark:border-orange-800 bg-white dark:bg-slate-950 px-2 py-1 font-mono text-xs font-semibold text-orange-700 dark:text-orange-300 focus:outline-none focus:ring-1 focus:ring-orange-600"
                      >
                        {sortedGradesDesc.map((g) => (
                          <option key={g.id} value={g.label}>
                            {g.label} ({g.points})
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {isLocked ? minWp.toFixed(1) : `${minWp.toFixed(0)}–${maxWp.toFixed(0)}`}
                    </td>

                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => setActiveDrawerSubjectId(subject.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-orange-400 dark:hover:border-orange-600 transition-colors whitespace-nowrap shrink-0"
                      >
                        <ClipboardList className="w-3.5 h-3.5 text-slate-500" />
                        <span>
                          {rollup.totalCount > 0
                            ? `${rollup.completedCount}/${rollup.totalCount}${
                                rollup.weightedPercentageOnCompleted !== null
                                  ? ` · ${rollup.weightedPercentageOnCompleted.toFixed(0)}%`
                                  : ''
                              }`
                            : subject.type === 'MDM'
                              ? 'MDM / Marks'
                              : 'Assessments'}
                        </span>
                      </button>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveSubject(subject.id)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        aria-label={`Remove ${subject.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {state.subjects.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    <BookOpen className="w-6 h-6 mx-auto mb-2 opacity-60" />
                    No subjects in this semester yet. Click "Add Subject" or "Reload Preset".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Validation issues banner */}
      {validationIssues.length > 0 && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
          <div className="font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Subject Validation & Weightage Checks
          </div>
          <ul className="list-disc pl-5 space-y-1">
            {validationIssues.map((issue) => (
              <li key={issue.subjectId}>
                <strong>{issue.subjectName}:</strong> {[...issue.errors, ...issue.warnings].join(' ')}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Section 3: Semester X & Cumulative Performance Summary (All Possible Cases: Min, Median, Max) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Semester {state.semesterNumber} & Cumulative Performance Summary
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {getSgpaFunnyPhrase(distribution.medianSgpa, state.semesterNumber)}
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {allLocked
              ? 'All subject grades fixed (1 exact outcome)'
              : `${distribution.totalCombinations} possible grade combinations evaluated`}
          </span>
        </div>

        {/* Semester SGPA Row: Min, Exact Median, Max */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Minimum SGPA</div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {distribution.minSgpa.toFixed(2)}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Exact: {distribution.minSgpa.toFixed(4)}
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl border border-orange-200 dark:border-orange-900/70 bg-white dark:bg-slate-900 p-4"
          >
            <div className="text-xs font-medium text-orange-700 dark:text-orange-400">
              Exact Median SGPA
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-orange-700 dark:text-orange-400">
              {distribution.medianSgpa.toFixed(2)}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Exact: {distribution.medianSgpa.toFixed(4)} · {distribution.totalCombinations} cases
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Maximum SGPA</div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {distribution.maxSgpa.toFixed(2)}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Exact: {distribution.maxSgpa.toFixed(4)}
            </div>
          </motion.div>
        </div>

        {/* Cumulative CGPA Row: Previous, Min, Exact Median, Max */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Previous CGPA</div>
            <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-800 dark:text-slate-200">
              {state.semesterNumber === 1
                ? 'N/A'
                : state.previousCgpa !== null
                  ? state.previousCgpa.toFixed(2)
                  : '—'}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {state.semesterNumber === 1 ? '0 prior cr' : `${effectivePreviousCredits} prior cr`}
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Minimum Updated CGPA</div>
            <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {distribution.minCgpa !== null ? distribution.minCgpa.toFixed(2) : '—'}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {distribution.minCgpa !== null ? distribution.minCgpa.toFixed(4) : 'Enter prior CGPA'}
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl border border-orange-200 dark:border-orange-900/70 bg-white dark:bg-slate-900 p-4"
          >
            <div className="text-xs font-medium text-orange-700 dark:text-orange-400">
              Exact Median Updated CGPA
            </div>
            <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-orange-700 dark:text-orange-400">
              {distribution.medianCgpa !== null ? distribution.medianCgpa.toFixed(2) : '—'}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {distribution.medianCgpa !== null
                ? `${likelyScenario.updatedTotalCredits} total cr (${distribution.medianCgpa.toFixed(4)})`
                : 'Enter prior CGPA'}
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Maximum Updated CGPA</div>
            <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {distribution.maxCgpa !== null ? distribution.maxCgpa.toFixed(2) : '—'}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {distribution.maxCgpa !== null ? distribution.maxCgpa.toFixed(4) : 'Enter prior CGPA'}
            </div>
          </motion.div>
        </div>

        {distribution.hasExplicitProbabilities && distribution.probWeightedSgpa !== null && (
          <div className="rounded-lg border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span>Probability-Weighted Expected Outcomes (from custom subject grade weights):</span>
            <span className="font-mono font-semibold tabular-nums">
              SGPA {distribution.probWeightedSgpa.toFixed(4)}
              {distribution.probWeightedCgpa !== null
                ? ` · Updated CGPA ${distribution.probWeightedCgpa.toFixed(4)}`
                : ''}
            </span>
          </div>
        )}
      </section>

      {/* Section 4: Target Final CGPA Planner */}
      <TargetCgpaPlanner
        state={state}
        effectivePreviousCredits={effectivePreviousCredits}
        currentSemesterCredits={likelyScenario.totalCredits}
        distribution={distribution}
        onUpdateTargetCgpa={onUpdateTargetCgpa}
        onUpdateRemainingCreditsOverride={onUpdateRemainingCreditsOverride}
      />

      {/* Section 5: Analytics Charts */}
      <AnalyticsCharts
        subjects={state.subjects}
        gradeScale={state.gradeScale}
        likelyScenario={likelyScenario}
        distribution={distribution}
        previousCgpa={state.previousCgpa}
        semesterNumber={state.semesterNumber}
      />

      {/* Assessment Side Drawer */}
      <AnimatePresence>
        {drawerSubject && (
          <AssessmentDrawer
            subject={drawerSubject}
            gradeScale={state.gradeScale}
            onClose={() => setActiveDrawerSubjectId(null)}
            onUpdateSubject={onUpdateSubject}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
