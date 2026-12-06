import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Info, Plus, Trash2 } from 'lucide-react';
import { HistoricalSemesterRecord, WorkspaceState } from '../types/academic';

interface AcademicHistoryProps {
  state: WorkspaceState;
  onUpdateHistoryRecord: (semester: number, patch: Partial<HistoricalSemesterRecord>) => void;
  onSyncPriorToCalculator: (semester: number, cgpa: number, credits: number) => void;
}

export const AcademicHistory: React.FC<AcademicHistoryProps> = ({
  state,
  onUpdateHistoryRecord,
  onSyncPriorToCalculator,
}) => {
  const [expandedSem, setExpandedSem] = useState<number | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const filledRecords = state.history.filter(
    (h) => h.officialSgpa !== null || h.officialCgpa !== null
  );

  const targetPriorSem = state.semesterNumber > 1 ? state.semesterNumber - 1 : null;
  const targetPriorRecord = targetPriorSem
    ? state.history.find((h) => h.semester === targetPriorSem)
    : null;

  const handleSync = () => {
    if (
      targetPriorRecord &&
      targetPriorRecord.officialCgpa !== null &&
      targetPriorRecord.cumulativeCredits !== null &&
      targetPriorRecord.cumulativeCredits > 0
    ) {
      onSyncPriorToCalculator(
        state.semesterNumber,
        targetPriorRecord.officialCgpa,
        targetPriorRecord.cumulativeCredits
      );
      setSyncMessage(
        `Synced Semester ${targetPriorRecord.semester} official CGPA (${targetPriorRecord.officialCgpa.toFixed(2)}) and cumulative credits (${targetPriorRecord.cumulativeCredits}) into the Calculator.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Multi-Semester Academic History (Optional)
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Track official SGPA, CGPA, and credits across Semesters 1–8. You never need to fill past semesters if you already know your official previous CGPA and credits.
            </p>
          </div>
          {targetPriorRecord &&
            targetPriorRecord.officialCgpa !== null &&
            targetPriorRecord.cumulativeCredits !== null && (
              <button
                type="button"
                onClick={handleSync}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
              >
                Use Sem {targetPriorRecord.semester} Record in Calculator
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-600 dark:text-slate-300">
          <Info className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
          <span>
            Precedence Rule: The Calculator always uses the official previous CGPA and curriculum-derived credits unless you explicitly click "Use Sem Record in Calculator" above. Missing historical grades are never guessed or reconstructed.
          </span>
        </div>

        {syncMessage && (
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-800 dark:text-emerald-300">
            {syncMessage}
          </div>
        )}
      </section>

      {/* Trend Strip when at least 1 semester logged */}
      {filledRecords.length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Official SGPA & CGPA Progression
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {state.history.map((h) => (
              <div
                key={h.semester}
                className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1.5"
              >
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sem {h.semester}
                </div>
                <div className="font-mono text-sm font-semibold tabular-nums text-orange-700 dark:text-orange-400">
                  {h.officialSgpa !== null ? `S: ${h.officialSgpa.toFixed(2)}` : 'S: —'}
                </div>
                <div className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                  {h.officialCgpa !== null ? `C: ${h.officialCgpa.toFixed(2)}` : 'C: —'}
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-orange-600 dark:bg-orange-500"
                    style={{
                      width: `${h.officialCgpa !== null ? Math.min(100, (h.officialCgpa / 10) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Semester 1–8 Record Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 w-28">Semester</th>
                <th className="py-3 px-3 w-32">Official SGPA</th>
                <th className="py-3 px-3 w-32">Official CGPA</th>
                <th className="py-3 px-3 w-32">Sem Credits</th>
                <th className="py-3 px-3 w-36">Cumulative Credits</th>
                <th className="py-3 px-3">Notes</th>
                <th className="py-3 px-4 text-right w-32">Grades</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.history.map((rec) => {
                const isExpanded = expandedSem === rec.semester;
                return (
                  <React.Fragment key={rec.semester}>
                    <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                        Semester {rec.semester}
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step="0.01"
                          placeholder="—"
                          value={rec.officialSgpa ?? ''}
                          onChange={(e) =>
                            onUpdateHistoryRecord(rec.semester, {
                              officialSgpa: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className="w-24 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step="0.01"
                          placeholder="—"
                          value={rec.officialCgpa ?? ''}
                          onChange={(e) =>
                            onUpdateHistoryRecord(rec.semester, {
                              officialCgpa: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className="w-24 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          placeholder="—"
                          value={rec.semesterCredits ?? ''}
                          onChange={(e) =>
                            onUpdateHistoryRecord(rec.semester, {
                              semesterCredits: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className="w-24 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          placeholder="—"
                          value={rec.cumulativeCredits ?? ''}
                          onChange={(e) =>
                            onUpdateHistoryRecord(rec.semester, {
                              cumulativeCredits: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className="w-24 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          placeholder="Optional remarks"
                          value={rec.notes}
                          onChange={(e) =>
                            onUpdateHistoryRecord(rec.semester, { notes: e.target.value })
                          }
                          className="w-full min-w-[140px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setExpandedSem(isExpanded ? null : rec.semester)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                        >
                          {rec.subjectGrades.length > 0 ? `${rec.subjectGrades.length} subj` : 'Optional'}
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/60 dark:bg-slate-950/60">
                        <td colSpan={7} className="p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              Semester {rec.semester} Subject-Wise Historical Grades (Optional)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateHistoryRecord(rec.semester, {
                                  subjectGrades: [
                                    ...rec.subjectGrades,
                                    { name: '', credits: 3, grade: 'A' },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-slate-900 dark:bg-orange-600 px-2.5 py-1 text-xs font-medium text-white"
                            >
                              <Plus className="w-3 h-3" />
                              Add Row
                            </button>
                          </div>

                          {rec.subjectGrades.length === 0 ? (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              No subject rows logged. Adding past subject grades is completely optional.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {rec.subjectGrades.map((sg, idx) => (
                                <div key={idx} className="flex flex-wrap items-center gap-2 text-xs">
                                  <input
                                    type="text"
                                    placeholder="Subject name"
                                    value={sg.name}
                                    onChange={(e) => {
                                      const copy = [...rec.subjectGrades];
                                      copy[idx] = { ...copy[idx], name: e.target.value };
                                      onUpdateHistoryRecord(rec.semester, { subjectGrades: copy });
                                    }}
                                    className="flex-1 min-w-[180px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1"
                                  />
                                  <input
                                    type="number"
                                    min={0.5}
                                    step="0.5"
                                    value={sg.credits}
                                    onChange={(e) => {
                                      const copy = [...rec.subjectGrades];
                                      copy[idx] = { ...copy[idx], credits: Number(e.target.value) };
                                      onUpdateHistoryRecord(rec.semester, { subjectGrades: copy });
                                    }}
                                    className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-mono tabular-nums"
                                  />
                                  <select
                                    value={sg.grade}
                                    onChange={(e) => {
                                      const copy = [...rec.subjectGrades];
                                      copy[idx] = { ...copy[idx], grade: e.target.value };
                                      onUpdateHistoryRecord(rec.semester, { subjectGrades: copy });
                                    }}
                                    className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                  >
                                    {state.gradeScale.map((g) => (
                                      <option key={g.id} value={g.label}>
                                        {g.label}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const copy = rec.subjectGrades.filter((_, i) => i !== idx);
                                      onUpdateHistoryRecord(rec.semester, { subjectGrades: copy });
                                    }}
                                    className="p-1 text-slate-400 hover:text-red-600"
                                    aria-label="Delete historical subject"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
