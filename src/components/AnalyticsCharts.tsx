import React, { useState } from 'react';
import {
  ExactDistributionResult,
  GradeDefinition,
  ScenarioCalculation,
  SubjectRecord,
} from '../types/academic';
import { computeAssessmentRollup, getGradePoints } from '../engine/calculator';

interface AnalyticsChartsProps {
  subjects: SubjectRecord[];
  gradeScale: GradeDefinition[];
  likelyScenario: ScenarioCalculation;
  distribution: ExactDistributionResult;
  previousCgpa: number | null;
  semesterNumber: number;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  subjects,
  gradeScale,
  distribution,
  previousCgpa,
  semesterNumber,
}) => {
  const [hoveredSgpaIdx, setHoveredSgpaIdx] = useState<number | null>(null);
  const [hoveredCgpaIdx, setHoveredCgpaIdx] = useState<number | null>(null);

  const validSubjects = subjects.filter((s) => s.credits > 0);
  const maxPossibleSubjectWp = Math.max(
    1,
    ...validSubjects.map((s) => s.credits * getGradePoints(s.maxGradeLabel, gradeScale))
  );

  const assessmentItems = validSubjects
    .map((s) => ({
      id: s.id,
      name: s.name,
      rollup: computeAssessmentRollup(s, gradeScale),
    }))
    .filter((item) => item.rollup.weightedPercentageOnCompleted !== null);

  // Grade range coverage: how many subjects allow each grade in their [Min, Max] window
  const gradeCounts = gradeScale.map((g) => {
    const matching = validSubjects.filter((s) => {
      const minPts = getGradePoints(s.minGradeLabel, gradeScale);
      const maxPts = getGradePoints(s.maxGradeLabel, gradeScale);
      return g.points >= Math.min(minPts, maxPts) && g.points <= Math.max(minPts, maxPts);
    });
    return {
      label: g.label,
      points: g.points,
      count: matching.length,
      credits: matching.reduce((sum, s) => sum + s.credits, 0),
    };
  });
  const maxGradeCredit = Math.max(1, ...gradeCounts.map((gc) => gc.credits));

  const maxSgpaProb = Math.max(0.01, ...distribution.sgpaHistogram.map((b) => b.probability));
  const maxCgpaProb = Math.max(0.01, ...distribution.cgpaHistogram.map((b) => b.probability));

  const comparisonBars = [
    { label: 'Minimum', sgpa: distribution.minSgpa, cgpa: distribution.minCgpa },
    { label: 'Exact Median', sgpa: distribution.medianSgpa, cgpa: distribution.medianCgpa },
    { label: 'Maximum', sgpa: distribution.maxSgpa, cgpa: distribution.maxCgpa },
  ];

  const totalMinWp = validSubjects.reduce(
    (sum, s) => sum + s.credits * getGradePoints(s.minGradeLabel, gradeScale),
    0
  );
  const totalMaxWp = validSubjects.reduce(
    (sum, s) => sum + s.credits * getGradePoints(s.maxGradeLabel, gradeScale),
    0
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Statistical & Performance Analytics
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Exact local distribution across {distribution.totalCombinations} possible grade combinations
            {distribution.hasExplicitProbabilities ? ' (weighted by subject probabilities)' : ' (all combinations equally weighted)'}.
          </p>
        </div>
      </div>

      {/* Row 1: Weighted Contribution + Scenario Envelope */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Weighted Point Range by Subject
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Orange band shows Minimum to Maximum weighted points per course
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {totalMinWp.toFixed(0)}–{totalMaxWp.toFixed(0)} pts
            </span>
          </div>

          {validSubjects.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Add at least one subject with positive credits to view weighted contributions.
            </p>
          ) : (
            <div className="space-y-3">
              {validSubjects.map((s) => {
                const minWp = s.credits * getGradePoints(s.minGradeLabel, gradeScale);
                const maxWp = s.credits * getGradePoints(s.maxGradeLabel, gradeScale);
                const minPct = (minWp / maxPossibleSubjectWp) * 100;
                const maxPct = (maxWp / maxPossibleSubjectWp) * 100;
                const isFixed = s.minGradeLabel === s.maxGradeLabel;

                return (
                  <div key={s.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-3">
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {s.name}{' '}
                        <span className="text-slate-400 dark:text-slate-500 font-normal">
                          · {s.credits} cr ·{' '}
                          {isFixed ? s.minGradeLabel : `${s.minGradeLabel}–${s.maxGradeLabel}`}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                        {isFixed ? `${minWp.toFixed(1)} pts` : `${minWp.toFixed(0)}–${maxWp.toFixed(0)} pts`}
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-orange-200/80 dark:bg-orange-950/80 transition-all duration-200"
                        style={{ width: `${minPct}%` }}
                      />
                      <div
                        className={`absolute inset-y-0 rounded-full transition-all duration-200 ${
                          isFixed
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-orange-600 dark:bg-orange-500'
                        }`}
                        style={{
                          left: isFixed ? '0%' : `${minPct}%`,
                          width: isFixed ? `${maxPct}%` : `${Math.max(2, maxPct - minPct)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Min / Exact Median / Max & Previous vs Updated CGPA */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Min · Exact Median · Max Comparison
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Across all {distribution.totalCombinations} valid grade combinations
                </p>
              </div>
              {semesterNumber > 1 && previousCgpa !== null && (
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  Prev CGPA: {previousCgpa.toFixed(2)}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {comparisonBars.map((row) => {
                const sgpaWidth = Math.min(100, Math.max(0, (row.sgpa / 10) * 100));
                const cgpaWidth = row.cgpa !== null ? Math.min(100, Math.max(0, (row.cgpa / 10) * 100)) : 0;

                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{row.label}</span>
                      <div className="flex items-center gap-4 font-mono tabular-nums">
                        <span className="text-orange-700 dark:text-orange-400">
                          SGPA {row.sgpa.toFixed(2)}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          CGPA {row.cgpa !== null ? row.cgpa.toFixed(2) : '—'}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-orange-600 dark:bg-orange-500 transition-all duration-200"
                          style={{ width: `${sgpaWidth}%` }}
                        />
                      </div>
                      <div className="relative h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        {row.cgpa !== null && (
                          <div
                            className="h-full rounded-full bg-slate-600 dark:bg-slate-400 transition-all duration-200"
                            style={{ width: `${cgpaWidth}%` }}
                          />
                        )}
                        {semesterNumber > 1 && previousCgpa !== null && (
                          <div
                            title={`Previous CGPA: ${previousCgpa.toFixed(2)}`}
                            className="absolute inset-y-0 w-0.5 bg-amber-500"
                            style={{ left: `${Math.min(100, (previousCgpa / 10) * 100)}%` }}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2 rounded-xs bg-orange-600 dark:bg-orange-500" />
              Semester SGPA
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2 rounded-xs bg-slate-600 dark:bg-slate-400" />
              Updated CGPA
            </span>
            {semesterNumber > 1 && previousCgpa !== null && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-0.5 h-3 bg-amber-500" />
                Previous CGPA Marker
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: SGPA Distribution + CGPA Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                SGPA Outcome Distribution
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Exact DP distribution across all Min–Max combinations
              </p>
            </div>
            <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              Median: {distribution.medianSgpa.toFixed(2)}
            </span>
          </div>

          {distribution.sgpaHistogram.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">No distribution data.</p>
          ) : (
            <div className="pt-2">
              <div className="flex items-end gap-2 h-40">
                {distribution.sgpaHistogram.map((bucket, idx) => {
                  const heightPct = Math.max(4, (bucket.probability / maxSgpaProb) * 100);
                  const isHovered = hoveredSgpaIdx === idx;
                  return (
                    <div
                      key={bucket.label + idx}
                      onMouseEnter={() => setHoveredSgpaIdx(idx)}
                      onMouseLeave={() => setHoveredSgpaIdx(null)}
                      className="flex-1 flex flex-col items-center justify-end h-full relative"
                    >
                      {isHovered && (
                        <div className="absolute -top-8 z-10 whitespace-nowrap rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-2 py-1 text-[11px] font-mono tabular-nums shadow-sm">
                          {bucket.label}: {(bucket.probability * 100).toFixed(1)}%
                        </div>
                      )}
                      <div
                        className="w-full rounded-t-md bg-orange-600/85 dark:bg-orange-500/85 hover:bg-orange-700 dark:hover:bg-orange-400 transition-all duration-150"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-start gap-2 border-t border-slate-100 dark:border-slate-800 pt-2">
                {distribution.sgpaHistogram.map((bucket, idx) => (
                  <div
                    key={bucket.label + idx}
                    className="flex-1 text-center font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums truncate"
                    title={bucket.label}
                  >
                    {bucket.label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Updated CGPA Outcome Distribution
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {semesterNumber === 1
                  ? 'Equals Semester 1 SGPA distribution'
                  : 'Weighted against official previous CGPA & curriculum prior credits'}
              </p>
            </div>
            <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              Median: {distribution.medianCgpa !== null ? distribution.medianCgpa.toFixed(2) : '—'}
            </span>
          </div>

          {distribution.cgpaHistogram.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Enter your official previous CGPA above to generate the updated CGPA distribution.
            </div>
          ) : (
            <div className="pt-2">
              <div className="flex items-end gap-2 h-40">
                {distribution.cgpaHistogram.map((bucket, idx) => {
                  const heightPct = Math.max(4, (bucket.probability / maxCgpaProb) * 100);
                  const isHovered = hoveredCgpaIdx === idx;
                  return (
                    <div
                      key={bucket.label + idx}
                      onMouseEnter={() => setHoveredCgpaIdx(idx)}
                      onMouseLeave={() => setHoveredCgpaIdx(null)}
                      className="flex-1 flex flex-col items-center justify-end h-full relative"
                    >
                      {isHovered && (
                        <div className="absolute -top-8 z-10 whitespace-nowrap rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-2 py-1 text-[11px] font-mono tabular-nums shadow-sm">
                          {bucket.label}: {(bucket.probability * 100).toFixed(1)}%
                        </div>
                      )}
                      <div
                        className="w-full rounded-t-md bg-emerald-600/85 dark:bg-emerald-500/85 hover:bg-emerald-700 dark:hover:bg-emerald-400 transition-all duration-150"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-start gap-2 border-t border-slate-100 dark:border-slate-800 pt-2">
                {distribution.cgpaHistogram.map((bucket, idx) => (
                  <div
                    key={bucket.label + idx}
                    className="flex-1 text-center font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums truncate"
                    title={bucket.label}
                  >
                    {bucket.label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Eligible Grade Spread + Assessment vs Class Average */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Eligible Grade Coverage Across Subjects
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Credits and courses spanning each grade inside your Min–Max windows
              </p>
            </div>
          </div>
          <div className="space-y-2.5">
            {gradeCounts.map((gc) => (
              <div key={gc.label} className="grid grid-cols-12 items-center gap-3 text-xs">
                <span className="col-span-2 font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  {gc.label} ({gc.points})
                </span>
                <div className="col-span-7 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-orange-600 dark:bg-orange-500 transition-all duration-200"
                    style={{ width: `${(gc.credits / maxGradeCredit) * 100}%` }}
                  />
                </div>
                <span className="col-span-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {gc.count} subj · {gc.credits} cr
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Assessment Score vs Class Average
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Completed component percentage compared against entered class averages
              </p>
            </div>
          </div>

          {assessmentItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Open any subject's Assessment Panel to log quizzes, midsem, labs, or class averages.
            </div>
          ) : (
            <div className="space-y-3">
              {assessmentItems.map(({ id, name, rollup }) => {
                const yours = rollup.weightedPercentageOnCompleted ?? 0;
                const classAvg = rollup.weightedClassAvgOnCompleted;
                return (
                  <div key={id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">{name}</span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                        You: {yours.toFixed(1)}%
                        {classAvg !== null ? ` · Avg: ${classAvg.toFixed(1)}%` : ''}
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                        style={{ width: `${Math.min(100, yours)}%` }}
                      />
                      {classAvg !== null && (
                        <div
                          title={`Class Avg: ${classAvg.toFixed(1)}%`}
                          className="absolute inset-y-0 w-0.5 bg-amber-500"
                          style={{ left: `${Math.min(100, classAvg)}%` }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
