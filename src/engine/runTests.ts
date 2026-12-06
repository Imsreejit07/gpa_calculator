import assert from 'node:assert/strict';
import {
  buildSubjectsForSemester,
  DEFAULT_GRADE_SCALE,
  getCurriculumPriorCredits,
  getCurriculumRemainingCredits,
  getSemesterPreset,
  MDM_STREAMS,
  SEMESTER_PRESETS,
} from '../data/curriculum';
import {
  clampGradeBounds,
  clampMinMaxBounds,
  computeAssessmentRollup,
  computeExactDistribution,
  computeScenarioMetrics,
  computeSensitivityAnalysis,
  computeTargetFinalProjection,
  validatePreviousRecord,
  validateSubjects,
} from './calculator';
import { GradeDefinition, SubjectRecord } from '../types/academic';

function approxEqual(actual: number, expected: number, eps = 1e-6, label = '') {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${label}: expected ${expected} (±${eps}), got ${actual}`
  );
}

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

// 1. Mandatory Numerical Reference Test (Sem 3 Customized 22-credit) with curriculum-derived prior credits (42)
test('Mandatory Semester 3 Reference Calculation (7.95 CGPA, PDF-derived 42 cr -> SGPA 8.64, CGPA 8.19)', () => {
  const derivedSem3Prior = getCurriculumPriorCredits(3);
  assert.equal(derivedSem3Prior, 42);

  const sem3 = buildSubjectsForSemester(3);
  assert.equal(sem3.length, 9);
  const totalCredits = sem3.reduce((s, c) => s + c.credits, 0);
  assert.equal(totalCredits, 22);
  assert.ok(!sem3.some((s) => s.name.toLowerCase().includes('indian knowledge systems')));
  assert.ok(sem3.some((s) => s.name === 'Introduction to Finance' && s.credits === 1));

  const gradeOverrides: Record<string, string> = {
    'Optimization Techniques': 'B+',
    'Embedded Systems Design': 'A+',
    'Communication System': 'A',
    'Design and Analysis of Algorithms': 'B+',
    'Object Oriented Programming': 'A',
    'Electronic Circuit-1': 'B+',
    'Electromagnetic Field Theory': 'A',
    'Multi-Disciplinary Minor-1': 'B+',
    'Introduction to Finance': 'A',
  };

  const configured = sem3.map((s) => {
    const g = gradeOverrides[s.name];
    return {
      ...s,
      ...clampMinMaxBounds(g, g, DEFAULT_GRADE_SCALE),
    };
  });

  const dist = computeExactDistribution(configured, DEFAULT_GRADE_SCALE, 3, 7.95, derivedSem3Prior);
  assert.equal(dist.totalCombinations, '1');
  approxEqual(dist.minSgpa, 190 / 22, 1e-7);
  approxEqual(dist.medianSgpa, 190 / 22, 1e-7);
  approxEqual(dist.maxSgpa, 190 / 22, 1e-7);
  assert.equal(dist.medianSgpa.toFixed(2), '8.64');
  approxEqual(dist.medianCgpa!, 523.9 / 64, 1e-7);
  assert.equal(dist.medianCgpa!.toFixed(2), '8.19');

  const res = computeScenarioMetrics(configured, DEFAULT_GRADE_SCALE, 3, 7.95, derivedSem3Prior, 'likely');
  assert.equal(res.totalCredits, 22);
  approxEqual(res.weightedPoints, 190, 1e-9, 'Current weighted points');
  approxEqual(res.sgpa, 190 / 22, 1e-7, 'SGPA');
  assert.equal(res.sgpa.toFixed(2), '8.64');
  approxEqual(res.previousWeightedPoints, 333.9, 1e-9, 'Previous weighted points');
  approxEqual(res.updatedWeightedPoints, 523.9, 1e-9, 'Updated weighted points');
  assert.equal(res.updatedTotalCredits, 64);
  assert.ok(res.updatedCgpa !== null);
  approxEqual(res.updatedCgpa!, 523.9 / 64, 1e-7, 'Updated CGPA');
  assert.equal(res.updatedCgpa!.toFixed(2), '8.19');
});

// 2. Semester 1 without previous CGPA
test('Semester 1 sets Updated CGPA equal to SGPA without previous CGPA', () => {
  assert.equal(getCurriculumPriorCredits(1), 0);
  const sem1 = buildSubjectsForSemester(1);
  assert.equal(sem1.reduce((s, c) => s + c.credits, 0), 21);
  const prevCheck = validatePreviousRecord(1, null, null);
  assert.equal(prevCheck.isValid, true);
  const res = computeScenarioMetrics(sem1, DEFAULT_GRADE_SCALE, 1, null, null, 'likely');
  approxEqual(res.sgpa, 9, 1e-9);
  approxEqual(res.updatedCgpa!, 9, 1e-9);
});

// 3. Semester 2–8 previous CGPA & curriculum-derived prior credits
test('Semesters 2-8 derive curriculum prior credits accurately and validate previous CGPA', () => {
  assert.equal(getCurriculumPriorCredits(2), 21);
  assert.equal(getCurriculumPriorCredits(3), 42);
  assert.equal(getCurriculumPriorCredits(4), 64);
  assert.equal(getCurriculumPriorCredits(4, { sem3UseOfficial23: true }), 65);
  assert.equal(getCurriculumPriorCredits(5), 86);
  assert.equal(getCurriculumPriorCredits(6), 107);
  assert.equal(getCurriculumPriorCredits(7), 132);
  assert.equal(getCurriculumPriorCredits(8), 151);

  assert.equal(validatePreviousRecord(2, null, 21).isValid, false);
  assert.equal(validatePreviousRecord(2, 8.2, 0).isValid, false);
  assert.equal(validatePreviousRecord(2, 10.5, 21).isValid, false);
  assert.equal(validatePreviousRecord(2, 8.2, 21).isValid, true);
});

// 4. All 8 semester presets & discrepancies
test('All 8 semester presets and discrepancies + 6 MDM streams loaded accurately', () => {
  assert.equal(SEMESTER_PRESETS.length, 8);
  assert.equal(MDM_STREAMS.length, 6);
  for (const stream of MDM_STREAMS) {
    assert.equal(stream.courses.length, 5);
  }
  assert.equal(getSemesterPreset(3).listedCredits, 22);
  assert.equal(getSemesterPreset(3).officialReferenceCredits, 23);
  assert.equal(getSemesterPreset(6).headingCredits, 20);
  assert.equal(getSemesterPreset(6).listedCredits, 25);
  assert.equal(getSemesterPreset(7).headingCredits, 21);
  assert.equal(getSemesterPreset(7).listedCredits, 19);
  assert.equal(getSemesterPreset(8).headingCredits, 12);
  assert.equal(getSemesterPreset(8).listedCredits, 6);
});

// 5. Odd and even combination counts for exact DP median
test('Exact DP median matches brute-force for odd and even combination counts', () => {
  // Odd: 1 subject with 3 allowed grades [B(7), B+(8), A(9)] -> median = 8
  const oddSub: SubjectRecord[] = [
    {
      id: 's1',
      name: 'Sub 1',
      code: 'X',
      type: 'PCC',
      credits: 3,
      minGradeLabel: 'B',
      likelyGradeLabel: 'B+',
      maxGradeLabel: 'A',
      actualGradeLabel: null,
      gradeProbabilities: null,
      assessments: [],
    },
  ];
  const oddDist = computeExactDistribution(oddSub, DEFAULT_GRADE_SCALE, 1, null, null);
  assert.equal(oddDist.totalCombinations, '3');
  approxEqual(oddDist.medianSgpa, 8, 1e-9);

  // Even: 2 subjects (3cr, 2cr) each with [B+(8), A(9)] -> 4 combos:
  // (8*3+8*2)/5 = 8.0, (8*3+9*2)/5 = 8.4, (9*3+8*2)/5 = 8.6, (9*3+9*2)/5 = 9.0
  // Central two = 8.4 and 8.6 -> median = 8.5
  const evenSubs: SubjectRecord[] = [
    { ...oddSub[0], id: 'e1', credits: 3, minGradeLabel: 'B+', likelyGradeLabel: 'A', maxGradeLabel: 'A' },
    { ...oddSub[0], id: 'e2', credits: 2, minGradeLabel: 'B+', likelyGradeLabel: 'A', maxGradeLabel: 'A' },
  ];
  const evenDist = computeExactDistribution(evenSubs, DEFAULT_GRADE_SCALE, 1, null, null);
  assert.equal(evenDist.totalCombinations, '4');
  approxEqual(evenDist.medianSgpa, 8.5, 1e-9);
});

// 6. Large grade-combination space (8^10 = 1,073,741,824 combinations)
test('Large combination space (8^10) executes fast via DP with exact BigInt count', () => {
  const subs: SubjectRecord[] = Array.from({ length: 10 }, (_, idx) => ({
    id: `big-${idx}`,
    name: `Course ${idx + 1}`,
    code: 'EC',
    type: 'PCC',
    credits: idx % 2 === 0 ? 3 : 2,
    minGradeLabel: 'F',
    likelyGradeLabel: 'A',
    maxGradeLabel: 'A+',
    actualGradeLabel: null,
    gradeProbabilities: null,
    assessments: [],
  }));
  const start = Date.now();
  const dist = computeExactDistribution(subs, DEFAULT_GRADE_SCALE, 1, null, null);
  const elapsed = Date.now() - start;
  assert.equal(dist.totalCombinations, (8n ** 10n).toString());
  assert.ok(elapsed < 500, `DP took too long: ${elapsed}ms`);
  approxEqual(dist.minSgpa, 0, 1e-9);
  approxEqual(dist.maxSgpa, 10, 1e-9);
});

// 7. Custom grading system & fractional credits
test('Custom grading scale and fractional credits calculate accurately', () => {
  const customScale: GradeDefinition[] = [
    { id: 'hd', label: 'HD', points: 4.0, minPercent: 85, maxPercent: 100, isPassing: true },
    { id: 'di', label: 'D', points: 3.0, minPercent: 70, maxPercent: 84.99, isPassing: true },
    { id: 'fl', label: 'F', points: 0.0, minPercent: 0, maxPercent: 69.99, isPassing: false },
  ];
  const subs: SubjectRecord[] = [
    {
      id: 'c1',
      name: 'Lab Project',
      code: 'EC',
      type: 'EL',
      credits: 1.5,
      minGradeLabel: 'D',
      likelyGradeLabel: 'HD',
      maxGradeLabel: 'HD',
      actualGradeLabel: null,
      gradeProbabilities: null,
      assessments: [
        {
          id: 'a1',
          name: 'Final Demo',
          maxMarks: 100,
          obtainedMarks: 88,
          weightage: 100,
          classAverage: 75,
          estimatedClassAverage: null,
          confidence: 'high',
          notes: '',
        },
      ],
    },
    {
      id: 'c2',
      name: 'Theory',
      code: 'EC',
      type: 'PCC',
      credits: 2.5,
      minGradeLabel: 'D',
      likelyGradeLabel: 'D',
      maxGradeLabel: 'HD',
      actualGradeLabel: null,
      gradeProbabilities: null,
      assessments: [],
    },
  ];
  const rollup = computeAssessmentRollup(subs[0], customScale);
  assert.equal(rollup.suggestedGradeLabel, 'HD');
  const res = computeScenarioMetrics(subs, customScale, 2, 3.2, 20, 'likely');
  approxEqual(res.sgpa, (1.5 * 4 + 2.5 * 3) / 4, 1e-9);
  approxEqual(res.updatedCgpa!, (3.2 * 20 + 13.5) / 24, 1e-9);
});

// 8. Missing marks remain unknown, invalid weightages & credits flagged, duplicates warned
test('Missing marks, invalid weightages, invalid credits, grade bounds, and duplicates handled strictly', () => {
  const sub: SubjectRecord = {
    id: 'm1',
    name: 'Signals',
    code: 'EC',
    type: 'PCC',
    credits: 3,
    minGradeLabel: 'A',
    likelyGradeLabel: 'B', // Invalid: likely < min
    maxGradeLabel: 'B+',
    actualGradeLabel: null,
    gradeProbabilities: null,
    assessments: [
      {
        id: 'q1',
        name: 'Quiz 1',
        maxMarks: 20,
        obtainedMarks: 15,
        weightage: 20,
        classAverage: null,
        estimatedClassAverage: null,
        confidence: 'high',
        notes: '',
      },
      {
        id: 'end',
        name: 'Endsem',
        maxMarks: 100,
        obtainedMarks: null, // Blank must stay unknown, NOT 0
        weightage: 50, // Total 70% != 100%
        classAverage: null,
        estimatedClassAverage: null,
        confidence: 'medium',
        notes: '',
      },
    ],
  };

  const rollup = computeAssessmentRollup(sub, DEFAULT_GRADE_SCALE);
  assert.equal(rollup.completedCount, 1);
  assert.equal(rollup.declaredWeightageSum, 70);
  approxEqual(rollup.weightedPercentageOnCompleted!, 75, 1e-9); // 15/20 = 75%, NOT diluted by blank Endsem
  assert.ok(rollup.weightageWarning !== null);

  const clamped = clampGradeBounds('A', 'B', 'B+', DEFAULT_GRADE_SCALE);
  assert.equal(clamped.minGradeLabel, 'A');
  assert.equal(clamped.likelyGradeLabel, 'A');
  assert.equal(clamped.maxGradeLabel, 'A');

  const dupAndInvalid: SubjectRecord[] = [
    sub,
    { ...sub, id: 'm2', credits: 0 },
  ];
  const issues = validateSubjects(dupAndInvalid, DEFAULT_GRADE_SCALE);
  assert.equal(issues.length, 2);
  assert.ok(issues[0].warnings.some((w) => w.includes('Duplicate')));
  assert.ok(issues[1].errors.some((e) => e.includes('Credits must be greater than 0')));
});

// 9. Actual grade vs predicted grade & explicit probability weighting & sensitivity
test('Confirmed grade locks range in DP and sensitivity ranks highest credit impact first', () => {
  const subs: SubjectRecord[] = [
    {
      id: 'x1',
      name: 'High Credit Course',
      code: 'EC1',
      type: 'PCC',
      credits: 4,
      minGradeLabel: 'B',
      likelyGradeLabel: 'B+',
      maxGradeLabel: 'A',
      actualGradeLabel: null,
      gradeProbabilities: { B: 20, 'B+': 60, A: 20 },
      assessments: [],
    },
    {
      id: 'x2',
      name: 'Confirmed Lab',
      code: 'EC2',
      type: 'PCC',
      credits: 2,
      minGradeLabel: 'C',
      likelyGradeLabel: 'B',
      maxGradeLabel: 'A+',
      actualGradeLabel: 'A',
      gradeProbabilities: null,
      assessments: [],
    },
  ];
  const dist = computeExactDistribution(subs, DEFAULT_GRADE_SCALE, 1, null, null);
  assert.equal(dist.totalCombinations, '3'); // Confirmed Lab locked to 1 grade ('A')
  assert.equal(dist.hasExplicitProbabilities, true);
  // High Credit expected gp = 0.2*7 + 0.6*8 + 0.2*9 = 8.0; Lab = 9.0 -> (4*8 + 2*9)/6 = 50/6
  approxEqual(dist.probWeightedSgpa!, 50 / 6, 1e-9);

  const sens = computeSensitivityAnalysis(subs, DEFAULT_GRADE_SCALE, 1, null, null);
  assert.equal(sens[0].subjectId, 'x1');
  approxEqual(sens[0].sgpaDeltaNext, 4 / 6, 1e-9);
});

// 10. Target Final CGPA Planner & Remaining Credits
test('Target Final CGPA computes exact required future average SGPA and difficulty tiers', () => {
  const remAfterSem3 = getCurriculumRemainingCredits(3);
  // Sem 4 (22) + Sem 5 (21) + Sem 6 (25) + Sem 7 (19) + Sem 8 (6) = 93
  assert.equal(remAfterSem3, 93);
  assert.equal(getCurriculumRemainingCredits(8), 0);

  // Use Sem 3 reference case: post-Sem 3 = 64 cr, CGPA = 523.9 / 64 = 8.1859375
  // Remaining = 93 cr -> Final = 157 cr
  // Target = 8.50 -> Total target wp = 8.50 * 157 = 1334.5
  // Required remaining wp = 1334.5 - 523.9 = 810.6
  // Required avg SGPA = 810.6 / 93 = 8.716129...
  const mockDist = {
    minSgpa: 8.6363636,
    maxSgpa: 8.6363636,
    medianSgpa: 8.6363636,
    expectedSgpa: 8.6363636,
    probWeightedSgpa: null,
    minCgpa: 523.9 / 64,
    maxCgpa: 523.9 / 64,
    medianCgpa: 523.9 / 64,
    expectedCgpa: 523.9 / 64,
    probWeightedCgpa: null,
    totalCombinations: '1',
    hasExplicitProbabilities: false,
    sgpaHistogram: [],
    cgpaHistogram: [],
  };

  const proj = computeTargetFinalProjection(8.5, mockDist, 22, 42, 93, DEFAULT_GRADE_SCALE);
  assert.equal(proj.currentTotalCreditsAfterSem, 64);
  assert.equal(proj.projectedFinalCredits, 157);
  approxEqual(proj.medianPath.requiredFutureAvgSgpa!, 810.6 / 93, 1e-6);
  assert.equal(proj.medianPath.tier, 'moderate');

  const impossibleProj = computeTargetFinalProjection(9.95, mockDist, 22, 42, 93, DEFAULT_GRADE_SCALE);
  assert.equal(impossibleProj.medianPath.tier, 'impossible');

  const achievedProj = computeTargetFinalProjection(3.0, mockDist, 22, 42, 93, DEFAULT_GRADE_SCALE);
  assert.equal(achievedProj.medianPath.tier, 'achieved');

  const sem8Proj = computeTargetFinalProjection(8.5, mockDist, 6, 151, 0, DEFAULT_GRADE_SCALE);
  assert.equal(sem8Proj.medianPath.tier, 'final-semester');
  assert.equal(sem8Proj.medianPath.requiredFutureAvgSgpa, null);
});

console.log(`\nAll ${passed} automated verification tests passed.`);
