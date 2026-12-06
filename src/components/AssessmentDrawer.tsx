import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import {
  AssessmentComponent,
  ConfidenceLevel,
  GradeDefinition,
  SubjectRecord,
} from '../types/academic';
import { MDM_STREAMS } from '../data/curriculum';
import {
  computeAssessmentRollup,
  getAllowedGradesForSubject,
} from '../engine/calculator';

interface AssessmentDrawerProps {
  subject: SubjectRecord;
  gradeScale: GradeDefinition[];
  onClose: () => void;
  onUpdateSubject: (updated: SubjectRecord) => void;
}

const PRESET_COMPONENTS = [
  'Quiz 1',
  'Quiz 2',
  'Midsem',
  'Endsem',
  'Viva',
  'Laboratory Examination',
  'Assignments',
  'Worksheets',
  'Project',
  'Attendance',
  'Practical Examination',
];

export const AssessmentDrawer: React.FC<AssessmentDrawerProps> = ({
  subject,
  gradeScale,
  onClose,
  onUpdateSubject,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<string>('Quiz 1');
  const [selectedMdmStreamId, setSelectedMdmStreamId] = useState<string>(subject.mdmStreamId ?? '');

  const rollup = computeAssessmentRollup(subject, gradeScale);
  const allowedGrades = getAllowedGradesForSubject(subject, gradeScale);
  const hasExplicitProbs = subject.gradeProbabilities !== null;

  const handleAddComponent = (nameToUse: string) => {
    const newComp: AssessmentComponent = {
      id: `comp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: nameToUse,
      maxMarks: 100,
      obtainedMarks: null,
      weightage: 20,
      classAverage: null,
      estimatedClassAverage: null,
      confidence: 'medium',
      notes: '',
    };
    onUpdateSubject({
      ...subject,
      assessments: [...subject.assessments, newComp],
    });
  };

  const handleUpdateComp = (compId: string, patch: Partial<AssessmentComponent>) => {
    onUpdateSubject({
      ...subject,
      assessments: subject.assessments.map((c) => (c.id === compId ? { ...c, ...patch } : c)),
    });
  };

  const handleRemoveComp = (compId: string) => {
    onUpdateSubject({
      ...subject,
      assessments: subject.assessments.filter((c) => c.id !== compId),
    });
  };

  const handleToggleProbabilities = () => {
    if (hasExplicitProbs) {
      onUpdateSubject({ ...subject, gradeProbabilities: null });
    } else {
      const equalPct = Math.round((100 / Math.max(1, allowedGrades.length)) * 10) / 10;
      const map: Record<string, number> = {};
      allowedGrades.forEach((g) => {
        map[g.label] = equalPct;
      });
      onUpdateSubject({ ...subject, gradeProbabilities: map });
    }
  };

  const handleApplyMdmCourse = (streamId: string, courseTitle: string) => {
    onUpdateSubject({
      ...subject,
      name: courseTitle,
      mdmStreamId: streamId,
    });
  };

  const probTotal = subject.gradeProbabilities
    ? allowedGrades.reduce((sum, g) => sum + Math.max(0, subject.gradeProbabilities?.[g.label] ?? 0), 0)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Assessments for ${subject.name}`}
    >
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-3xl h-full overflow-y-auto bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {subject.code} · {subject.type} · {subject.credits} Credits
            </p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
              {subject.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close assessment panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* MDM Quick-Pick Selector */}
          {(subject.type === 'MDM' || subject.name.toLowerCase().includes('minor') || selectedMdmStreamId) && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Multi-Disciplinary Minor (MDM) Quick-Pick
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select one of the 6 tentative MDM streams from the July 2025 curriculum to populate the exact course title.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    MDM Stream
                  </label>
                  <select
                    value={selectedMdmStreamId}
                    onChange={(e) => setSelectedMdmStreamId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="">Choose MDM stream...</option>
                    {MDM_STREAMS.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
                {selectedMdmStreamId && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Course from Stream
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) handleApplyMdmCourse(selectedMdmStreamId, e.target.value);
                      }}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="">Select course title to apply...</option>
                      {MDM_STREAMS.find((s) => s.id === selectedMdmStreamId)?.courses.map((c, idx) => (
                        <option key={c} value={c}>
                          MDM-{idx + 1}: {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Rollup Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Logged</div>
              <div className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {rollup.completedCount} / {rollup.totalCount}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Declared Weightage</div>
              <div
                className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                  rollup.totalCount > 0 && Math.abs(rollup.declaredWeightageSum - 100) > 0.01
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {rollup.declaredWeightageSum.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Scored % (Known)</div>
              <div className="mt-1 font-mono text-base font-semibold tabular-nums text-orange-700 dark:text-orange-400">
                {rollup.weightedPercentageOnCompleted !== null
                  ? `${rollup.weightedPercentageOnCompleted.toFixed(2)}%`
                  : 'Unknown'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Class Avg %</div>
              <div className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                {rollup.weightedClassAvgOnCompleted !== null
                  ? `${rollup.weightedClassAvgOnCompleted.toFixed(2)}%`
                  : '—'}
              </div>
            </div>
          </div>

          {/* Warnings / Auto-Suggested Grade */}
          {rollup.hasInvalidMarks && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Invalid assessment input detected: ensure max marks &gt; 0 and obtained marks are between 0 and max marks.
              </span>
            </div>
          )}

          {rollup.weightageWarning && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {rollup.weightageWarning} Unknown marks remain blank and are never treated as zero.
              </span>
            </div>
          )}

          {rollup.suggestedGradeLabel && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-800 dark:text-emerald-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Based on your configured percentage boundaries, your current weighted score maps to{' '}
                  <strong className="font-mono">{rollup.suggestedGradeLabel}</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSubject({
                    ...subject,
                    minGradeLabel: rollup.suggestedGradeLabel!,
                    likelyGradeLabel: rollup.suggestedGradeLabel!,
                    maxGradeLabel: rollup.suggestedGradeLabel!,
                  })
                }
                className="px-2.5 py-1 rounded-md bg-emerald-700 text-white font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                Lock as Min & Max
              </button>
            </div>
          )}

          {/* Add Assessment Component Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Assessment Components
            </h3>
            <div className="flex items-center gap-2">
              <select
                value={selectedPreset}
                onChange={(e) => setSelectedPreset(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                {PRESET_COMPONENTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
                <option value="Custom Component">Custom Component</option>
              </select>
              <button
                type="button"
                onClick={() => handleAddComponent(selectedPreset)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Component
              </button>
            </div>
          </div>

          {/* Component List */}
          {subject.assessments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No assessment components logged yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add quizzes, midsem, endsem, viva, or lab exams. Leave future marks blank until scores are released.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {subject.assessments.map((comp) => {
                const invalidObtained =
                  comp.obtainedMarks !== null &&
                  (comp.obtainedMarks < 0 || comp.obtainedMarks > comp.maxMarks);
                return (
                  <div
                    key={comp.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={comp.name}
                        onChange={(e) => handleUpdateComp(comp.id, { name: e.target.value })}
                        placeholder="Component name"
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm font-medium text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveComp(comp.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        aria-label={`Remove ${comp.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="block text-slate-500 dark:text-slate-400 mb-1">Max Marks</label>
                        <input
                          type="number"
                          min={0.5}
                          step="any"
                          value={comp.maxMarks}
                          onChange={(e) =>
                            handleUpdateComp(comp.id, {
                              maxMarks: e.target.value === '' ? 0 : Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 dark:text-slate-400 mb-1">
                          Obtained (Blank = Unknown)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          placeholder="Unknown"
                          value={comp.obtainedMarks ?? ''}
                          onChange={(e) =>
                            handleUpdateComp(comp.id, {
                              obtainedMarks: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 ${
                            invalidObtained
                              ? 'border-red-500 dark:border-red-500'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 dark:text-slate-400 mb-1">Weightage (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="any"
                          value={comp.weightage}
                          onChange={(e) =>
                            handleUpdateComp(comp.id, {
                              weightage: e.target.value === '' ? 0 : Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 dark:text-slate-400 mb-1">Class Average</label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          placeholder="Optional"
                          value={comp.classAverage ?? ''}
                          onChange={(e) =>
                            handleUpdateComp(comp.id, {
                              classAverage: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 dark:text-slate-400 mb-1">Est. Class Avg</label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          placeholder="Optional"
                          value={comp.estimatedClassAverage ?? ''}
                          onChange={(e) =>
                            handleUpdateComp(comp.id, {
                              estimatedClassAverage: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 dark:text-slate-400 mb-1">Confidence</label>
                        <select
                          value={comp.confidence}
                          onChange={(e) =>
                            handleUpdateComp(comp.id, { confidence: e.target.value as ConfidenceLevel })
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-slate-900 dark:text-slate-100"
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={comp.notes}
                        onChange={(e) => handleUpdateComp(comp.id, { notes: e.target.value })}
                        placeholder="Optional notes (e.g., best 2 of 3 quizzes, relative grading benchmark)"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Optional Explicit Grade Probabilities */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Explicit Grade Probabilities (Optional)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Leave disabled for equal-weight median calculation. Enable only if you want to assign explicit weights across your allowed grade range ({subject.minGradeLabel} to {subject.maxGradeLabel}).
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleProbabilities}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  hasExplicitProbs
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {hasExplicitProbs ? 'Disable Probabilities' : 'Set Probabilities'}
              </button>
            </div>

            {hasExplicitProbs && (
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {allowedGrades.map((g) => (
                    <div key={g.label} className="space-y-1">
                      <label className="block text-xs font-mono text-slate-600 dark:text-slate-300">
                        {g.label} ({g.points}) %
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={subject.gradeProbabilities?.[g.label] ?? 0}
                        onChange={(e) =>
                          onUpdateSubject({
                            ...subject,
                            gradeProbabilities: {
                              ...(subject.gradeProbabilities ?? {}),
                              [g.label]: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)),
                            },
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  Entered weight sum: {probTotal.toFixed(1)} (automatically normalized to 100% during distribution calculation).
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
