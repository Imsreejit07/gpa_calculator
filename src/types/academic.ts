export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface GradeDefinition {
  id: string;
  label: string;
  points: number;
  minPercent: number | null;
  maxPercent: number | null;
  isPassing: boolean;
}

export interface AssessmentComponent {
  id: string;
  name: string;
  maxMarks: number;
  obtainedMarks: number | null;
  weightage: number;
  classAverage: number | null;
  estimatedClassAverage: number | null;
  confidence: ConfidenceLevel;
  notes: string;
}

export interface SubjectRecord {
  id: string;
  name: string;
  code: string;
  type: string;
  credits: number;
  mdmStreamId?: string;
  isCustom?: boolean;
  minGradeLabel: string;
  likelyGradeLabel: string;
  maxGradeLabel: string;
  actualGradeLabel: string | null;
  gradeProbabilities: Record<string, number> | null;
  assessments: AssessmentComponent[];
}

export interface CurriculumCoursePreset {
  name: string;
  code: string;
  type: string;
  credits: number;
  hours: string;
  mdmSlot?: number;
}

export interface SemesterPreset {
  semester: number;
  title: string;
  headingCredits: number;
  listedCredits: number;
  courses: CurriculumCoursePreset[];
  discrepancyNote?: string;
  customNote?: string;
  officialReferenceCourses?: CurriculumCoursePreset[];
  officialReferenceCredits?: number;
}

export interface MdmStream {
  id: string;
  name: string;
  coordinators: string[];
  courses: string[];
}

export interface HistoricalSemesterRecord {
  semester: number;
  officialSgpa: number | null;
  officialCgpa: number | null;
  semesterCredits: number | null;
  cumulativeCredits: number | null;
  notes: string;
  subjectGrades: Array<{
    name: string;
    credits: number;
    grade: string;
  }>;
}

export interface SavedScenario {
  id: string;
  name: string;
  createdAt: string;
  semesterNumber: number;
  subjectGrades: Record<string, string>;
  sgpa: number;
  updatedCgpa: number | null;
}

export interface WorkspaceState {
  semesterNumber: number;
  previousCgpa: number | null;
  previousCredits: number | null;
  targetFinalCgpa: number | null;
  remainingCreditsOverride: number | null;
  curriculumMode: 'preset' | 'custom';
  sem3UseOfficial23: boolean;
  gradeScale: GradeDefinition[];
  minPassingPercent: number | null;
  institutionRuleNote: string;
  subjects: SubjectRecord[];
  history: HistoricalSemesterRecord[];
  savedScenarios: SavedScenario[];
}

export type TargetDifficultyTier =
  | 'achieved'
  | 'comfortable'
  | 'moderate'
  | 'ambitious'
  | 'impossible'
  | 'final-semester';

export interface TargetOutcomePath {
  label: string;
  afterSemCgpa: number | null;
  requiredFutureAvgSgpa: number | null;
  tier: TargetDifficultyTier;
}

export interface TargetProjectionResult {
  targetFinalCgpa: number;
  currentTotalCreditsAfterSem: number;
  remainingCredits: number;
  projectedFinalCredits: number;
  minPath: TargetOutcomePath;
  medianPath: TargetOutcomePath;
  maxPath: TargetOutcomePath;
}

export interface AssessmentRollup {
  completedCount: number;
  totalCount: number;
  declaredWeightageSum: number;
  completedWeightageSum: number;
  weightedPercentageOnCompleted: number | null;
  weightedClassAvgOnCompleted: number | null;
  hasInvalidMarks: boolean;
  weightageWarning: string | null;
  suggestedGradeLabel: string | null;
}

export interface SubjectValidationIssue {
  subjectId: string;
  subjectName: string;
  errors: string[];
  warnings: string[];
}

export interface ScenarioCalculation {
  totalCredits: number;
  weightedPoints: number;
  sgpa: number;
  previousWeightedPoints: number;
  updatedTotalCredits: number;
  updatedWeightedPoints: number;
  updatedCgpa: number | null;
  subjectBreakdown: Array<{
    subjectId: string;
    name: string;
    credits: number;
    gradeLabel: string;
    gradePoints: number;
    weightedPoints: number;
    contributionShare: number;
    isActual: boolean;
  }>;
}

export interface DistributionBucket {
  minValue: number;
  maxValue: number;
  label: string;
  probability: number;
  count: number;
}

export interface ExactDistributionResult {
  minSgpa: number;
  maxSgpa: number;
  medianSgpa: number;
  expectedSgpa: number;
  probWeightedSgpa: number | null;
  minCgpa: number | null;
  maxCgpa: number | null;
  medianCgpa: number | null;
  expectedCgpa: number | null;
  probWeightedCgpa: number | null;
  totalCombinations: string;
  hasExplicitProbabilities: boolean;
  sgpaHistogram: DistributionBucket[];
  cgpaHistogram: DistributionBucket[];
}

export interface SensitivityItem {
  subjectId: string;
  name: string;
  credits: number;
  currentGrade: string;
  nextGrade: string | null;
  sgpaDeltaNext: number;
  cgpaDeltaNext: number | null;
  sgpaDeltaAtoAPlus: number;
  sgpaDeltaBPlusToA: number;
}
