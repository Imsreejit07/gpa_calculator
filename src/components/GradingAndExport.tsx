import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ExactDistributionResult,
  GradeDefinition,
  ScenarioCalculation,
  WorkspaceState,
} from '../types/academic';
import { DEFAULT_GRADE_SCALE } from '../data/curriculum';
import {
  exportReportCsv,
  exportWorkspaceJson,
  parseImportedWorkspaceJson,
} from '../utils/storageAndExport';

interface GradingAndExportProps {
  state: WorkspaceState;
  effectivePreviousCredits: number;
  likelyScenario: ScenarioCalculation;
  distribution: ExactDistributionResult;
  isLocalStorageOptedIn: boolean;
  onUpdateGradeScale: (nextScale: GradeDefinition[]) => void;
  onUpdateRules: (minPassingPercent: number | null, institutionRuleNote: string) => void;
  onImportState: (imported: WorkspaceState) => void;
  onResetAll: () => void;
  onToggleLocalStorageOptIn: (enable: boolean) => void;
  onEraseAllSavedData: () => void;
}

export const GradingAndExport: React.FC<GradingAndExportProps> = ({
  state,
  effectivePreviousCredits,
  likelyScenario,
  distribution,
  isLocalStorageOptedIn,
  onUpdateGradeScale,
  onUpdateRules,
  onImportState,
  onResetAll,
  onToggleLocalStorageOptIn,
  onEraseAllSavedData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmErase, setConfirmErase] = useState(false);

  const handleGradeChange = (id: string, patch: Partial<GradeDefinition>) => {
    onUpdateGradeScale(state.gradeScale.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleAddGrade = () => {
    const newGrade: GradeDefinition = {
      id: `grade-${Date.now()}`,
      label: 'New',
      points: 0,
      minPercent: null,
      maxPercent: null,
      isPassing: true,
    };
    onUpdateGradeScale([...state.gradeScale, newGrade]);
  };

  const handleRemoveGrade = (id: string) => {
    if (state.gradeScale.length <= 2) return;
    onUpdateGradeScale(state.gradeScale.filter((g) => g.id !== id));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseImportedWorkspaceJson(String(reader.result ?? ''));
      if (result.error) {
        setImportFeedback({ type: 'err', text: result.error });
      } else if (result.state) {
        onImportState(result.state);
        setImportFeedback({
          type: 'ok',
          text: `Imported Semester ${result.state.semesterNumber} configuration cleanly.`,
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Configurable Grading Scale */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Configurable Grading Scale & Institutional Rules
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Default scale (A+=10 down to F=0) is fully editable. Verify grade points and percentage boundaries against your institution's official ordinance.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateGradeScale(DEFAULT_GRADE_SCALE)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Default Scale
            </button>
            <button
              type="button"
              onClick={handleAddGrade}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Grade Tier
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Percentage ranges are left unconfigured by default so the application never invents arbitrary relative-grading cutoffs. If you enter Min % and Max % ranges below, the Assessment Panel will suggest grades automatically.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">Grade Label</th>
                <th className="py-2.5 px-3">Grade Points</th>
                <th className="py-2.5 px-3">Min % (Optional)</th>
                <th className="py-2.5 px-3">Max % (Optional)</th>
                <th className="py-2.5 px-3">Passing</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.gradeScale.map((g) => (
                <tr key={g.id}>
                  <td className="py-2 pr-3">
                    <input
                      type="text"
                      value={g.label}
                      onChange={(e) => handleGradeChange(g.id, { label: e.target.value })}
                      className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={g.points}
                      onChange={(e) =>
                        handleGradeChange(g.id, {
                          points: e.target.value === '' ? 0 : Number(e.target.value),
                        })
                      }
                      className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      placeholder="Manual"
                      value={g.minPercent ?? ''}
                      onChange={(e) =>
                        handleGradeChange(g.id, {
                          minPercent: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      placeholder="Manual"
                      value={g.maxPercent ?? ''}
                      onChange={(e) =>
                        handleGradeChange(g.id, {
                          maxPercent: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="checkbox"
                      checked={g.isPassing}
                      onChange={(e) => handleGradeChange(g.id, { isPassing: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-orange-600"
                    />
                  </td>
                  <td className="py-2 pl-3 text-right">
                    <button
                      type="button"
                      disabled={state.gradeScale.length <= 2}
                      onClick={() => handleRemoveGrade(g.id)}
                      className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                      aria-label={`Remove grade ${g.label}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Minimum Passing Marks % (Optional)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              placeholder="e.g., 35 or 40"
              value={state.minPassingPercent ?? ''}
              onChange={(e) =>
                onUpdateRules(
                  e.target.value === '' ? null : Number(e.target.value),
                  state.institutionRuleNote
                )
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Institutional Grading / Ordinance Note
            </label>
            <input
              type="text"
              value={state.institutionRuleNote}
              onChange={(e) => onUpdateRules(state.minPassingPercent, e.target.value)}
              placeholder="e.g., IIIT-NR relative grading confirmed with academic handbook"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </section>

      {/* Export, Import & Privacy Control Center */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export & Reports */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Export & Printable Academic Reports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exports include selected semester, subjects, credits, configured grading scale, and statistical assumptions with zero personal identifiers.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => exportReportCsv(state, effectivePreviousCredits, likelyScenario, distribution)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Export CSV Report
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Printer className="w-4 h-4 text-orange-600" />
              Print / Save PDF Report
            </button>

            <button
              type="button"
              onClick={() => exportWorkspaceJson(state)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Download className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              Export JSON Config
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Upload className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              Import JSON Config
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {importFeedback && (
            <div
              className={`rounded-lg border p-3 text-xs ${
                importFeedback.type === 'ok'
                  ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300'
              }`}
            >
              {importFeedback.text}
            </div>
          )}
        </section>

        {/* Privacy & Opt-In Local Storage */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Privacy-First Local Storage & Reset
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            All SGPA, CGPA, assessment, and probability calculations execute strictly on your device. No grades, marks, or personal identifiers are ever transmitted to external servers, analytics, or URLs.
          </p>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Opt-In Browser Storage
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isLocalStorageOptedIn
                  ? 'Enabled by your explicit consent. Changes save locally on this device.'
                  : 'Disabled by default (strictly in-memory). Enable only if you want data kept after refresh.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleLocalStorageOptIn(!isLocalStorageOptedIn)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isLocalStorageOptedIn
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isLocalStorageOptedIn ? 'Saving Enabled' : 'Enable Saving'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset All Inputs
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}

            {!confirmErase ? (
              <button
                type="button"
                onClick={() => setConfirmErase(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-900/70 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete All Saved Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onEraseAllSavedData();
                    setConfirmErase(false);
                  }}
                  className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                >
                  Confirm Delete All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmErase(false)}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
