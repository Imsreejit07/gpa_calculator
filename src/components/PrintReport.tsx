import React from 'react';
import {
  ExactDistributionResult,
  ScenarioCalculation,
  WorkspaceState,
} from '../types/academic';
import { computeAssessmentRollup, getGradePoints } from '../engine/calculator';

interface PrintReportProps {
  state: WorkspaceState;
  effectivePreviousCredits: number;
  likelyScenario: ScenarioCalculation;
  distribution: ExactDistributionResult;
}

export const PrintReport: React.FC<PrintReportProps> = ({
  state,
  effectivePreviousCredits,
  likelyScenario,
  distribution,
}) => {
  return (
    <div className="hidden print:block text-slate-900 bg-white space-y-6">
      <div className="border-b border-slate-300 pb-4">
        <h1 className="text-xl font-bold">
          IIIT Naya Raipur — B.Tech ECE Academic Performance Report
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Semester {state.semesterNumber} · Curriculum Mode: {state.curriculumMode} · Generated locally on{' '}
          {new Date().toLocaleDateString()}
        </p>
      </div>

      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-400">
            <th className="py-1.5">Subject</th>
            <th className="py-1.5 text-right">Credits</th>
            <th className="py-1.5 text-center">Minimum Grade</th>
            <th className="py-1.5 text-center">Maximum Grade</th>
            <th className="py-1.5 text-right">Weighted Span</th>
            <th className="py-1.5 text-right">Assessments</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {state.subjects.map((s) => {
            const minWp = s.credits * getGradePoints(s.minGradeLabel, state.gradeScale);
            const maxWp = s.credits * getGradePoints(s.maxGradeLabel, state.gradeScale);
            const rollup = computeAssessmentRollup(s, state.gradeScale);
            return (
              <tr key={s.id}>
                <td className="py-1.5">{s.name}</td>
                <td className="py-1.5 text-right font-mono tabular-nums">{s.credits}</td>
                <td className="py-1.5 text-center font-mono">{s.minGradeLabel}</td>
                <td className="py-1.5 text-center font-mono font-semibold">{s.maxGradeLabel}</td>
                <td className="py-1.5 text-right font-mono tabular-nums">
                  {s.minGradeLabel === s.maxGradeLabel
                    ? minWp.toFixed(1)
                    : `${minWp.toFixed(0)}–${maxWp.toFixed(0)}`}
                </td>
                <td className="py-1.5 text-right font-mono tabular-nums">
                  {rollup.weightedPercentageOnCompleted !== null
                    ? `${rollup.weightedPercentageOnCompleted.toFixed(1)}%`
                    : `${rollup.completedCount}/${rollup.totalCount}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="grid grid-cols-3 gap-3 text-xs print-break-avoid">
        <div className="border border-slate-300 rounded p-2.5">
          <div className="text-slate-500">Minimum SGPA</div>
          <div className="font-mono text-base font-bold tabular-nums">{distribution.minSgpa.toFixed(2)}</div>
        </div>
        <div className="border border-slate-300 rounded p-2.5">
          <div className="text-slate-500">Exact Median SGPA</div>
          <div className="font-mono text-base font-bold tabular-nums">{distribution.medianSgpa.toFixed(2)}</div>
        </div>
        <div className="border border-slate-300 rounded p-2.5">
          <div className="text-slate-500">Maximum SGPA</div>
          <div className="font-mono text-base font-bold tabular-nums">{distribution.maxSgpa.toFixed(2)}</div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 text-xs print-break-avoid">
        <div className="border border-slate-300 rounded p-2.5">
          <div className="text-slate-500">Prior CGPA</div>
          <div className="font-mono text-sm font-bold tabular-nums">
            {state.semesterNumber === 1 ? 'N/A' : (state.previousCgpa?.toFixed(2) ?? '—')} ({effectivePreviousCredits} cr)
          </div>
        </div>
        <div className="border border-slate-300 rounded p-2.5">
          <div className="text-slate-500">Minimum Updated CGPA</div>
          <div className="font-mono text-sm font-bold tabular-nums">
            {distribution.minCgpa !== null ? distribution.minCgpa.toFixed(2) : '—'}
          </div>
        </div>
        <div className="border border-slate-300 rounded p-2.5">
          <div className="text-slate-500">Exact Median Updated CGPA</div>
          <div className="font-mono text-sm font-bold tabular-nums">
            {distribution.medianCgpa !== null ? distribution.medianCgpa.toFixed(2) : '—'}
          </div>
        </div>
        <div className="border border-slate-300 rounded p-2.5">
          <div className="text-slate-500">Maximum Updated CGPA</div>
          <div className="font-mono text-sm font-bold tabular-nums">
            {distribution.maxCgpa !== null ? distribution.maxCgpa.toFixed(2) : '—'}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-300 pt-3 text-[11px] text-slate-600 space-y-1">
        <div>
          Total Semester Credits: {likelyScenario.totalCredits} · Total Valid Grade Combinations:{' '}
          {distribution.totalCombinations}
        </div>
        <div>
          Configured Grade Scale:{' '}
          {state.gradeScale.map((g) => `${g.label}=${g.points}`).join(', ')}
        </div>
        <div>Note: Predicted ranges are analytical estimates, not confirmed institutional results.</div>
      </div>
    </div>
  );
};
