import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Sparkles, Target } from 'lucide-react';
import {
  ExactDistributionResult,
  GradeDefinition,
  TargetDifficultyTier,
  WorkspaceState,
} from '../types/academic';
import { getCurriculumRemainingCredits } from '../data/curriculum';
import { computeTargetFinalProjection } from '../engine/calculator';
import { getTargetFunnyPhrase } from '../utils/funnyPhrases';

interface TargetCgpaPlannerProps {
  state: WorkspaceState;
  effectivePreviousCredits: number;
  currentSemesterCredits: number;
  distribution: ExactDistributionResult;
  onUpdateTargetCgpa: (val: number | null) => void;
  onUpdateRemainingCreditsOverride: (val: number | null) => void;
}

const TIER_STYLES: Record<TargetDifficultyTier, { badge: string; label: string; bar: string }> = {
  achieved: {
    badge: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300',
    label: 'Already Secured',
    bar: 'bg-emerald-600 dark:bg-emerald-500',
  },
  comfortable: {
    badge: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300',
    label: 'Comfortable Cruise',
    bar: 'bg-emerald-600 dark:bg-emerald-500',
  },
  moderate: {
    badge: 'border-orange-200 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300',
    label: 'Solid Push',
    bar: 'bg-orange-600 dark:bg-orange-500',
  },
  ambitious: {
    badge: 'border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300',
    label: 'Demon Mode',
    bar: 'bg-amber-500',
  },
  impossible: {
    badge: 'border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300',
    label: 'Exceeds Max Scale',
    bar: 'bg-red-600 dark:bg-red-500',
  },
  'final-semester': {
    badge: 'border-orange-200 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300',
    label: 'Final Semester',
    bar: 'bg-orange-600 dark:bg-orange-500',
  },
};

export const TargetCgpaPlanner: React.FC<TargetCgpaPlannerProps> = ({
  state,
  effectivePreviousCredits,
  currentSemesterCredits,
  distribution,
  onUpdateTargetCgpa,
  onUpdateRemainingCreditsOverride,
}) => {
  const [showRemainingOverride, setShowRemainingOverride] = useState(false);
  const [phraseSeed, setPhraseSeed] = useState(0);

  const derivedRemainingCredits = getCurriculumRemainingCredits(state.semesterNumber, {
    sem3UseOfficial23: state.sem3UseOfficial23,
  });
  const effectiveRemainingCredits =
    state.semesterNumber === 8
      ? 0
      : state.remainingCreditsOverride !== null && state.remainingCreditsOverride >= 0
        ? state.remainingCreditsOverride
        : derivedRemainingCredits;

  const maxScalePoints =
    state.gradeScale.length > 0
      ? Math.max(...state.gradeScale.map((g: GradeDefinition) => g.points))
      : 10;

  const validTarget =
    state.targetFinalCgpa !== null &&
    !Number.isNaN(state.targetFinalCgpa) &&
    state.targetFinalCgpa >= 0 &&
    state.targetFinalCgpa <= maxScalePoints;

  const projection = validTarget
    ? computeTargetFinalProjection(
        state.targetFinalCgpa!,
        distribution,
        currentSemesterCredits,
        effectivePreviousCredits,
        effectiveRemainingCredits,
        state.gradeScale
      )
    : null;

  const medianTier: TargetDifficultyTier = projection?.medianPath.tier ?? 'moderate';
  const medianFunnyText = getTargetFunnyPhrase(medianTier, phraseSeed);

  const formatReq = (val: number | null) => {
    if (val === null) return '—';
    if (val <= 0) return '0.00 (Locked)';
    return val.toFixed(2);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-900/60 text-orange-600 dark:text-orange-400">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              Target Final CGPA Planner (Graduation Outlook)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Enter your desired graduation CGPA to calculate the exact average SGPA needed across your remaining semesters.
            </p>
          </div>
        </div>

        {/* Quick Target Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[7.5, 8.0, 8.5, 9.0].map((presetVal) => {
            const active = state.targetFinalCgpa === presetVal;
            return (
              <button
                key={presetVal}
                type="button"
                onClick={() => onUpdateTargetCgpa(presetVal)}
                className={`px-2.5 py-1 rounded-md font-mono text-xs font-medium transition-colors tabular-nums ${
                  active
                    ? 'bg-orange-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {presetVal.toFixed(1)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inputs Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Target Final CGPA at Graduation (0.00 – {maxScalePoints.toFixed(2)})
          </label>
          <input
            type="number"
            min={0}
            max={maxScalePoints}
            step="0.05"
            placeholder="e.g., 8.50"
            value={state.targetFinalCgpa ?? ''}
            onChange={(e) =>
              onUpdateTargetCgpa(e.target.value === '' ? null : Number(e.target.value))
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600"
          />
        </div>

        <div className="md:col-span-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {state.semesterNumber < 8
                ? `Remaining Credits (Sem ${state.semesterNumber + 1}–8)`
                : 'Remaining Future Credits'}
            </label>
            {state.semesterNumber < 8 && (
              <button
                type="button"
                onClick={() => setShowRemainingOverride((v) => !v)}
                className="text-[11px] font-medium text-orange-700 dark:text-orange-400 hover:underline"
              >
                {showRemainingOverride ? 'Hide override' : 'Override'}
              </button>
            )}
          </div>

          {showRemainingOverride && state.semesterNumber < 8 ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                step="1"
                value={state.remainingCreditsOverride ?? derivedRemainingCredits}
                onChange={(e) =>
                  onUpdateRemainingCreditsOverride(
                    e.target.value === '' ? null : Number(e.target.value)
                  )
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-600"
              />
              {state.remainingCreditsOverride !== null && (
                <button
                  type="button"
                  onClick={() => onUpdateRemainingCreditsOverride(null)}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0"
                >
                  Use {derivedRemainingCredits}
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400 text-xs">
                {state.semesterNumber === 8
                  ? 'Final semester active'
                  : state.remainingCreditsOverride !== null
                    ? 'Custom override'
                    : 'Auto from PDF curriculum'}
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {effectiveRemainingCredits} cr
              </span>
            </div>
          )}
        </div>

        <div className="md:col-span-3 flex flex-col justify-end">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
            <span>Degree Total Used</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {effectivePreviousCredits + currentSemesterCredits + effectiveRemainingCredits} cr
            </span>
          </div>
        </div>
      </div>

      {/* Results Area */}
      <AnimatePresence mode="wait">
        {!validTarget ? (
          <motion.div
            key="target-empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500 dark:text-slate-400"
          >
            Enter a Target Final CGPA above (or click a preset like 8.0 / 8.5) to compute the required average SGPA for your remaining semesters.
          </motion.div>
        ) : projection?.medianPath.afterSemCgpa === null ? (
          <motion.div
            key="target-needs-prior"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200"
          >
            Enter your Official CGPA after Semester {state.semesterNumber - 1} in the top configuration panel to project your required future average.
          </motion.div>
        ) : state.semesterNumber === 8 && projection ? (
          <motion.div
            key="target-sem8"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[projection.minPath, projection.medianPath, projection.maxPath].map((path) => {
                const met = path.afterSemCgpa !== null && path.afterSemCgpa >= projection.targetFinalCgpa;
                return (
                  <div
                    key={path.label}
                    className={`rounded-xl border p-4 ${
                      met
                        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400">{path.label}</div>
                    <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {path.afterSemCgpa?.toFixed(2) ?? '—'} Final CGPA
                    </div>
                    <div
                      className={`mt-1 text-xs font-medium ${
                        met ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {met
                        ? `Meets target (${projection.targetFinalCgpa.toFixed(2)})`
                        : `Short by ${(projection.targetFinalCgpa - (path.afterSemCgpa ?? 0)).toFixed(2)}`}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ) : projection ? (
          <motion.div
            key={`target-active-${state.semesterNumber}-${projection.targetFinalCgpa}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { path: projection.minPath, highlight: false },
                { path: projection.medianPath, highlight: true },
                { path: projection.maxPath, highlight: false },
              ].map(({ path, highlight }) => {
                const style = TIER_STYLES[path.tier];
                const pctBar =
                  path.requiredFutureAvgSgpa === null
                    ? 0
                    : Math.min(100, Math.max(0, (path.requiredFutureAvgSgpa / maxScalePoints) * 100));

                return (
                  <motion.div
                    key={path.label}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className={`rounded-xl border p-4 space-y-2.5 ${
                      highlight
                        ? 'border-orange-300 dark:border-orange-800 bg-orange-50/30 dark:bg-orange-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {path.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${style.badge}`}>
                        {style.label}
                      </span>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Required Avg SGPA (Sem {state.semesterNumber + 1}–8)
                      </div>
                      <div
                        className={`mt-0.5 font-mono text-2xl font-bold tabular-nums ${
                          path.tier === 'impossible'
                            ? 'text-red-600 dark:text-red-400'
                            : highlight
                              ? 'text-orange-700 dark:text-orange-400'
                              : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {formatReq(path.requiredFutureAvgSgpa)}
                      </div>
                    </div>

                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pctBar}%` }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-full rounded-full ${style.bar}`}
                      />
                    </div>

                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      Post-Sem {state.semesterNumber} CGPA: {path.afterSemCgpa?.toFixed(2) ?? '—'} ·{' '}
                      {projection.remainingCredits} cr left
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Animated Funny Phrase Card */}
            <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/60 dark:bg-orange-950/30 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Sparkles className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`${medianTier}-${phraseSeed}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium"
                  >
                    {medianFunnyText}
                  </motion.p>
                </AnimatePresence>
              </div>
              <button
                type="button"
                onClick={() => setPhraseSeed((s) => s + 1)}
                className="inline-flex items-center gap-1 rounded-md border border-orange-300 dark:border-orange-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-orange-700 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3 h-3" />
                Another Quip
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
};
