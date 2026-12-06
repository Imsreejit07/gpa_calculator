import {
  ExactDistributionResult,
  ScenarioCalculation,
  WorkspaceState,
} from '../types/academic';
import { computeAssessmentRollup, getGradePoints } from '../engine/calculator';

const OPT_IN_KEY = 'iiitnr_ece_local_opt_in';
const STATE_KEY = 'iiitnr_ece_workspace_v1';

export function isLocalStorageOptedIn(): boolean {
  try {
    return window.localStorage.getItem(OPT_IN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function loadOptedInState(): WorkspaceState | null {
  if (!isLocalStorageOptedIn()) return null;
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof parsed.semesterNumber === 'number' &&
      Array.isArray(parsed.subjects) &&
      Array.isArray(parsed.gradeScale)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveOptedInState(state: WorkspaceState): boolean {
  if (!isLocalStorageOptedIn()) return false;
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function optInAndSaveState(state: WorkspaceState): boolean {
  try {
    window.localStorage.setItem(OPT_IN_KEY, 'true');
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function revokeOptInAndEraseAll(): void {
  try {
    window.localStorage.removeItem(OPT_IN_KEY);
    window.localStorage.removeItem(STATE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

export function exportWorkspaceJson(state: WorkspaceState): void {
  const payload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    institution: 'IIIT Naya Raipur - B.Tech ECE (July 2025 Curriculum)',
    privacyNotice: 'Exported locally from browser memory. Contains no server identifiers.',
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `iiitnr-ece-sem${state.semesterNumber}-config.json`);
}

export function parseImportedWorkspaceJson(rawText: string): { state?: WorkspaceState; error?: string } {
  try {
    const parsed = JSON.parse(rawText);
    const candidate = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (
      !candidate ||
      typeof candidate.semesterNumber !== 'number' ||
      candidate.semesterNumber < 1 ||
      candidate.semesterNumber > 8 ||
      !Array.isArray(candidate.subjects) ||
      !Array.isArray(candidate.gradeScale)
    ) {
      return { error: 'Invalid configuration JSON format. Expected semesterNumber, subjects, and gradeScale.' };
    }
    return { state: candidate as WorkspaceState };
  } catch {
    return { error: 'Could not parse JSON file. Ensure the file is valid JSON.' };
  }
}

function escapeCsv(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportReportCsv(
  state: WorkspaceState,
  effectivePreviousCredits: number,
  likelyScenario: ScenarioCalculation,
  distribution: ExactDistributionResult
): void {
  const rows: string[][] = [];

  rows.push(['IIIT Naya Raipur B.Tech ECE Academic Report']);
  rows.push(['Semester', String(state.semesterNumber)]);
  rows.push(['Curriculum Mode', state.curriculumMode]);
  rows.push([
    `Previous Official CGPA (after Sem ${state.semesterNumber - 1})`,
    state.semesterNumber === 1 ? 'N/A (Semester 1)' : String(state.previousCgpa ?? 'Not Set'),
  ]);
  rows.push([
    'Prior Completed Credits (Derived from Curriculum PDF)',
    String(effectivePreviousCredits),
  ]);
  rows.push([]);
  rows.push(['Summary Statistics (Across All Possible Grade Combinations)']);
  rows.push(['Total Possible Combinations', distribution.totalCombinations]);
  rows.push(['Minimum SGPA', distribution.minSgpa.toFixed(4)]);
  rows.push(['Exact Median SGPA', distribution.medianSgpa.toFixed(4)]);
  rows.push(['Maximum SGPA', distribution.maxSgpa.toFixed(4)]);
  if (distribution.probWeightedSgpa !== null) {
    rows.push(['Probability-Weighted SGPA', distribution.probWeightedSgpa.toFixed(4)]);
  }
  rows.push(['Minimum Updated CGPA', distribution.minCgpa !== null ? distribution.minCgpa.toFixed(4) : 'N/A']);
  rows.push(['Exact Median Updated CGPA', distribution.medianCgpa !== null ? distribution.medianCgpa.toFixed(4) : 'N/A']);
  rows.push(['Maximum Updated CGPA', distribution.maxCgpa !== null ? distribution.maxCgpa.toFixed(4) : 'N/A']);
  rows.push(['Total Semester Credits', String(likelyScenario.totalCredits)]);
  rows.push([]);

  rows.push([
    'Subject',
    'Code',
    'Type',
    'Credits',
    'Minimum Grade',
    'Maximum Grade',
    'Min Weighted Points',
    'Max Weighted Points',
    'Completed Assessments',
    'Weighted Assessment %',
  ]);

  for (const s of state.subjects) {
    const rollup = computeAssessmentRollup(s, state.gradeScale);
    const minPts = getGradePoints(s.minGradeLabel, state.gradeScale);
    const maxPts = getGradePoints(s.maxGradeLabel, state.gradeScale);
    rows.push([
      s.name,
      s.code,
      s.type,
      String(s.credits),
      s.minGradeLabel,
      s.maxGradeLabel,
      (s.credits * minPts).toFixed(2),
      (s.credits * maxPts).toFixed(2),
      `${rollup.completedCount}/${rollup.totalCount}`,
      rollup.weightedPercentageOnCompleted !== null ? `${rollup.weightedPercentageOnCompleted.toFixed(2)}%` : 'Unknown',
    ]);
  }

  rows.push([]);
  rows.push(['Configured Grading Scale']);
  rows.push(['Grade Label', 'Grade Points', 'Min %', 'Max %', 'Passing']);
  for (const g of state.gradeScale) {
    rows.push([
      g.label,
      String(g.points),
      g.minPercent !== null ? String(g.minPercent) : 'Manual',
      g.maxPercent !== null ? String(g.maxPercent) : 'Manual',
      g.isPassing ? 'Yes' : 'No',
    ]);
  }

  const csvContent = rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `iiitnr-ece-sem${state.semesterNumber}-report.csv`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
