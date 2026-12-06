import {
  AssessmentRollup,
  DistributionBucket,
  ExactDistributionResult,
  GradeDefinition,
  ScenarioCalculation,
  SensitivityItem,
  SubjectRecord,
  SubjectValidationIssue,
  TargetDifficultyTier,
  TargetOutcomePath,
  TargetProjectionResult,
} from '../types/academic';

export function sortGradeScaleDesc(gradeScale: GradeDefinition[]): GradeDefinition[] {
  return [...gradeScale].sort((a, b) => b.points - a.points);
}

export function getGradePoints(label: string | null | undefined, gradeScale: GradeDefinition[]): number {
  if (!label) return 0;
  const found = gradeScale.find((g) => g.label === label);
  return found ? found.points : 0;
}

export function clampMinMaxBounds(
  minLabel: string,
  maxLabel: string,
  gradeScale: GradeDefinition[]
): { minGradeLabel: string; likelyGradeLabel: string; maxGradeLabel: string } {
  const sortedAsc = [...gradeScale].sort((a, b) => a.points - b.points);
  if (sortedAsc.length === 0) {
    return { minGradeLabel: minLabel, likelyGradeLabel: maxLabel, maxGradeLabel: maxLabel };
  }
  const indexOf = (lbl: string) => {
    const idx = sortedAsc.findIndex((g) => g.label === lbl);
    return idx === -1 ? 0 : idx;
  };
  const minIdx = indexOf(minLabel);
  let maxIdx = indexOf(maxLabel);
  if (maxIdx < minIdx) {
    maxIdx = minIdx;
  }
  const midIdx = Math.floor((minIdx + maxIdx) / 2);

  return {
    minGradeLabel: sortedAsc[minIdx].label,
    likelyGradeLabel: sortedAsc[midIdx].label,
    maxGradeLabel: sortedAsc[maxIdx].label,
  };
}

export function clampGradeBounds(
  minLabel: string,
  likelyLabel: string,
  maxLabel: string,
  gradeScale: GradeDefinition[]
): { minGradeLabel: string; likelyGradeLabel: string; maxGradeLabel: string } {
  const sortedAsc = [...gradeScale].sort((a, b) => a.points - b.points);
  if (sortedAsc.length === 0) {
    return { minGradeLabel: minLabel, likelyGradeLabel: likelyLabel, maxGradeLabel: maxLabel };
  }
  const indexOf = (lbl: string) => {
    const idx = sortedAsc.findIndex((g) => g.label === lbl);
    return idx === -1 ? 0 : idx;
  };
  const minIdx = indexOf(minLabel);
  let likelyIdx = indexOf(likelyLabel);
  let maxIdx = indexOf(maxLabel);

  if (maxIdx < minIdx) {
    maxIdx = minIdx;
  }
  if (likelyIdx < minIdx) {
    likelyIdx = minIdx;
  }
  if (likelyIdx > maxIdx) {
    likelyIdx = maxIdx;
  }

  return {
    minGradeLabel: sortedAsc[minIdx].label,
    likelyGradeLabel: sortedAsc[likelyIdx].label,
    maxGradeLabel: sortedAsc[maxIdx].label,
  };
}

export function getAllowedGradesForSubject(
  subject: SubjectRecord,
  gradeScale: GradeDefinition[]
): GradeDefinition[] {
  const sortedAsc = [...gradeScale].sort((a, b) => a.points - b.points);
  if (subject.actualGradeLabel) {
    const exact = sortedAsc.find((g) => g.label === subject.actualGradeLabel);
    if (exact) return [exact];
  }
  const minPts = getGradePoints(subject.minGradeLabel, gradeScale);
  const maxPts = getGradePoints(subject.maxGradeLabel, gradeScale);
  const low = Math.min(minPts, maxPts);
  const high = Math.max(minPts, maxPts);
  const allowed = sortedAsc.filter((g) => g.points >= low && g.points <= high);
  return allowed.length > 0 ? allowed : [sortedAsc[0]].filter(Boolean);
}

export function validatePreviousRecord(
  semesterNumber: number,
  previousCgpa: number | null,
  previousCredits: number | null
): { isValid: boolean; errors: string[] } {
  if (semesterNumber === 1) {
    return { isValid: true, errors: [] };
  }
  const errors: string[] = [];
  if (previousCgpa === null || Number.isNaN(previousCgpa)) {
    errors.push(`Official CGPA after Semester ${semesterNumber - 1} is required.`);
  } else if (previousCgpa < 0 || previousCgpa > 10) {
    errors.push('Previous CGPA must be between 0.00 and 10.00.');
  }

  if (previousCredits === null || Number.isNaN(previousCredits) || previousCredits <= 0) {
    errors.push('Curriculum prior credits must be greater than 0 for Semesters 2–8.');
  }

  return { isValid: errors.length === 0, errors };
}

export function computeAssessmentRollup(
  subject: SubjectRecord,
  gradeScale: GradeDefinition[]
): AssessmentRollup {
  const components = subject.assessments;
  let declaredWeightageSum = 0;
  let completedWeightageSum = 0;
  let weightedFractionSum = 0;
  let weightedClassAvgSum = 0;
  let completedClassAvgWeightSum = 0;
  let completedCount = 0;
  let hasInvalidMarks = false;

  for (const comp of components) {
    const validMax = comp.maxMarks > 0;
    const validWeight = comp.weightage >= 0;
    if (!validMax || !validWeight) {
      hasInvalidMarks = true;
    }
    declaredWeightageSum += Math.max(0, comp.weightage);

    if (comp.obtainedMarks !== null && !Number.isNaN(comp.obtainedMarks)) {
      if (comp.obtainedMarks < 0 || (validMax && comp.obtainedMarks > comp.maxMarks)) {
        hasInvalidMarks = true;
      } else if (validMax && comp.weightage > 0) {
        completedCount += 1;
        completedWeightageSum += comp.weightage;
        weightedFractionSum += (comp.obtainedMarks / comp.maxMarks) * comp.weightage;
      } else if (validMax && comp.weightage === 0) {
        completedCount += 1;
      }
    }

    const avgSource = comp.classAverage ?? comp.estimatedClassAverage;
    if (avgSource !== null && !Number.isNaN(avgSource) && validMax && comp.weightage > 0) {
      if (avgSource >= 0 && avgSource <= comp.maxMarks) {
        completedClassAvgWeightSum += comp.weightage;
        weightedClassAvgSum += (avgSource / comp.maxMarks) * comp.weightage;
      }
    }
  }

  const weightedPercentageOnCompleted =
    completedWeightageSum > 0 ? (weightedFractionSum / completedWeightageSum) * 100 : null;
  const weightedClassAvgOnCompleted =
    completedClassAvgWeightSum > 0 ? (weightedClassAvgSum / completedClassAvgWeightSum) * 100 : null;

  let weightageWarning: string | null = null;
  if (components.length > 0 && Math.abs(declaredWeightageSum - 100) > 0.01) {
    weightageWarning = `Declared component weightages total ${declaredWeightageSum.toFixed(1)}% instead of 100%.`;
  }

  let suggestedGradeLabel: string | null = null;
  const hasAnyBoundaries = gradeScale.some((g) => g.minPercent !== null && g.maxPercent !== null);
  if (hasAnyBoundaries && weightedPercentageOnCompleted !== null) {
    const pct = weightedPercentageOnCompleted;
    const sorted = sortGradeScaleDesc(gradeScale);
    const match = sorted.find(
      (g) => g.minPercent !== null && g.maxPercent !== null && pct >= g.minPercent && pct <= g.maxPercent
    );
    if (match) {
      suggestedGradeLabel = match.label;
    }
  }

  return {
    completedCount,
    totalCount: components.length,
    declaredWeightageSum,
    completedWeightageSum,
    weightedPercentageOnCompleted,
    weightedClassAvgOnCompleted,
    hasInvalidMarks,
    weightageWarning,
    suggestedGradeLabel,
  };
}

export function validateSubjects(
  subjects: SubjectRecord[],
  gradeScale: GradeDefinition[]
): SubjectValidationIssue[] {
  const issues: SubjectValidationIssue[] = [];
  const nameCounts = new Map<string, number>();

  for (const s of subjects) {
    const norm = s.name.trim().toLowerCase();
    if (norm) {
      nameCounts.set(norm, (nameCounts.get(norm) ?? 0) + 1);
    }
  }

  for (const s of subjects) {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!s.name.trim()) {
      errors.push('Subject name cannot be empty.');
    } else if ((nameCounts.get(s.name.trim().toLowerCase()) ?? 0) > 1) {
      warnings.push('Duplicate subject name detected. Ensure courses are not double-counted.');
    }

    if (Number.isNaN(s.credits) || s.credits <= 0) {
      errors.push('Credits must be greater than 0.');
    }

    const minPts = getGradePoints(s.minGradeLabel, gradeScale);
    const maxPts = getGradePoints(s.maxGradeLabel, gradeScale);

    if (minPts > maxPts) {
      errors.push('Grade bounds must satisfy Minimum ≤ Maximum.');
    }

    const rollup = computeAssessmentRollup(s, gradeScale);
    if (rollup.hasInvalidMarks) {
      errors.push('One or more assessment components have invalid max marks, negative marks, or obtained > max.');
    }
    if (rollup.weightageWarning) {
      warnings.push(rollup.weightageWarning);
    }

    if (errors.length > 0 || warnings.length > 0) {
      issues.push({
        subjectId: s.id,
        subjectName: s.name || 'Unnamed Subject',
        errors,
        warnings,
      });
    }
  }

  return issues;
}

export type ScenarioMode = 'min' | 'likely' | 'max' | 'confirmedOrLikely';

export function computeScenarioMetrics(
  subjects: SubjectRecord[],
  gradeScale: GradeDefinition[],
  semesterNumber: number,
  previousCgpa: number | null,
  previousCredits: number | null,
  mode: ScenarioMode,
  gradeOverrideMap?: Record<string, string>
): ScenarioCalculation {
  const validSubjects = subjects.filter((s) => !Number.isNaN(s.credits) && s.credits > 0);
  const totalCredits = validSubjects.reduce((sum, s) => sum + s.credits, 0);

  let weightedPoints = 0;
  const rawBreakdown = validSubjects.map((s) => {
    let gradeLabel = s.likelyGradeLabel;
    let isActual = false;

    if (gradeOverrideMap && gradeOverrideMap[s.id]) {
      gradeLabel = gradeOverrideMap[s.id];
    } else if (s.actualGradeLabel) {
      gradeLabel = s.actualGradeLabel;
      isActual = true;
    } else if (mode === 'min') {
      gradeLabel = s.minGradeLabel;
    } else if (mode === 'max') {
      gradeLabel = s.maxGradeLabel;
    }

    const gradePoints = getGradePoints(gradeLabel, gradeScale);
    const wp = s.credits * gradePoints;
    weightedPoints += wp;
    return {
      subjectId: s.id,
      name: s.name,
      credits: s.credits,
      gradeLabel,
      gradePoints,
      weightedPoints: wp,
      isActual,
    };
  });

  const sgpa = totalCredits > 0 ? weightedPoints / totalCredits : 0;

  const subjectBreakdown = rawBreakdown.map((item) => ({
    ...item,
    contributionShare: weightedPoints > 0 ? (item.weightedPoints / weightedPoints) * 100 : 0,
  }));

  if (semesterNumber === 1) {
    return {
      totalCredits,
      weightedPoints,
      sgpa,
      previousWeightedPoints: 0,
      updatedTotalCredits: totalCredits,
      updatedWeightedPoints: weightedPoints,
      updatedCgpa: totalCredits > 0 ? sgpa : null,
      subjectBreakdown,
    };
  }

  const prevValid = validatePreviousRecord(semesterNumber, previousCgpa, previousCredits).isValid;
  if (!prevValid || previousCgpa === null || previousCredits === null) {
    return {
      totalCredits,
      weightedPoints,
      sgpa,
      previousWeightedPoints: 0,
      updatedTotalCredits: totalCredits,
      updatedWeightedPoints: weightedPoints,
      updatedCgpa: null,
      subjectBreakdown,
    };
  }

  const previousWeightedPoints = previousCgpa * previousCredits;
  const updatedTotalCredits = previousCredits + totalCredits;
  const updatedWeightedPoints = previousWeightedPoints + weightedPoints;
  const updatedCgpa = updatedTotalCredits > 0 ? updatedWeightedPoints / updatedTotalCredits : null;

  return {
    totalCredits,
    weightedPoints,
    sgpa,
    previousWeightedPoints,
    updatedTotalCredits,
    updatedWeightedPoints,
    updatedCgpa,
    subjectBreakdown,
  };
}

function buildHistogramFromEntries(
  entries: Array<{ value: number; prob: number; count: number }>,
  binCount = 8
): DistributionBucket[] {
  if (entries.length === 0) return [];
  const minV = entries[0].value;
  const maxV = entries[entries.length - 1].value;

  if (Math.abs(maxV - minV) < 1e-9 || entries.length <= 6) {
    // Group identical rounded values cleanly
    const grouped = new Map<string, DistributionBucket>();
    for (const e of entries) {
      const lbl = e.value.toFixed(2);
      const existing = grouped.get(lbl);
      if (existing) {
        existing.probability += e.prob;
        existing.count += e.count;
      } else {
        grouped.set(lbl, {
          minValue: e.value,
          maxValue: e.value,
          label: lbl,
          probability: e.prob,
          count: e.count,
        });
      }
    }
    return Array.from(grouped.values());
  }

  const step = (maxV - minV) / binCount;
  const buckets: DistributionBucket[] = Array.from({ length: binCount }, (_, idx) => {
    const start = minV + idx * step;
    const end = idx === binCount - 1 ? maxV : start + step;
    return {
      minValue: start,
      maxValue: end,
      label: `${start.toFixed(2)}–${end.toFixed(2)}`,
      probability: 0,
      count: 0,
    };
  });

  for (const e of entries) {
    let idx = Math.floor((e.value - minV) / step);
    if (idx < 0) idx = 0;
    if (idx >= binCount) idx = binCount - 1;
    buckets[idx].probability += e.prob;
    buckets[idx].count += e.count;
  }

  return buckets;
}

export function computeExactDistribution(
  subjects: SubjectRecord[],
  gradeScale: GradeDefinition[],
  semesterNumber: number,
  previousCgpa: number | null,
  previousCredits: number | null
): ExactDistributionResult {
  const validSubjects = subjects.filter((s) => !Number.isNaN(s.credits) && s.credits > 0);
  const totalCredits = validSubjects.reduce((sum, s) => sum + s.credits, 0);

  if (validSubjects.length === 0 || totalCredits <= 0) {
    return {
      minSgpa: 0,
      maxSgpa: 0,
      medianSgpa: 0,
      expectedSgpa: 0,
      probWeightedSgpa: null,
      minCgpa: null,
      maxCgpa: null,
      medianCgpa: null,
      expectedCgpa: null,
      probWeightedCgpa: null,
      totalCombinations: '0',
      hasExplicitProbabilities: false,
      sgpaHistogram: [],
      cgpaHistogram: [],
    };
  }

  const minCalc = computeScenarioMetrics(
    validSubjects,
    gradeScale,
    semesterNumber,
    previousCgpa,
    previousCredits,
    'min'
  );
  const likelyCalc = computeScenarioMetrics(
    validSubjects,
    gradeScale,
    semesterNumber,
    previousCgpa,
    previousCredits,
    'likely'
  );
  const maxCalc = computeScenarioMetrics(
    validSubjects,
    gradeScale,
    semesterNumber,
    previousCgpa,
    previousCredits,
    'max'
  );

  // Integer scaling for exact DP over weighted grade points (100 handles up to 2 decimal places on credits/points)
  const SCALE = 100;
  let uniformDp = new Map<number, bigint>();
  uniformDp.set(0, 1n);

  let hasExplicitProbabilities = false;
  for (const s of validSubjects) {
    if (s.gradeProbabilities && !s.actualGradeLabel) {
      const allowed = getAllowedGradesForSubject(s, gradeScale);
      const sumP = allowed.reduce((acc, g) => acc + Math.max(0, s.gradeProbabilities?.[g.label] ?? 0), 0);
      if (sumP > 0) {
        hasExplicitProbabilities = true;
        break;
      }
    }
  }

  let probDp = new Map<number, number>();
  probDp.set(0, 1);

  for (const s of validSubjects) {
    const allowed = getAllowedGradesForSubject(s, gradeScale);
    const nextUniform = new Map<number, bigint>();
    const nextProb = new Map<number, number>();

    // Determine probabilities for this subject if explicit probabilities are present
    const rawWeights = allowed.map((g) => {
      if (s.actualGradeLabel || !s.gradeProbabilities) return 1;
      return Math.max(0, s.gradeProbabilities[g.label] ?? 0);
    });
    const weightSum = rawWeights.reduce((a, b) => a + b, 0);
    const normalizedProbs =
      weightSum > 0 ? rawWeights.map((w) => w / weightSum) : allowed.map(() => 1 / allowed.length);

    for (const [sumKey, count] of uniformDp.entries()) {
      for (const g of allowed) {
        const delta = Math.round(s.credits * g.points * SCALE);
        const nextKey = sumKey + delta;
        nextUniform.set(nextKey, (nextUniform.get(nextKey) ?? 0n) + count);
      }
    }
    uniformDp = nextUniform;

    if (hasExplicitProbabilities) {
      for (const [sumKey, p] of probDp.entries()) {
        for (let i = 0; i < allowed.length; i++) {
          const g = allowed[i];
          const gpProb = normalizedProbs[i];
          if (gpProb <= 0) continue;
          const delta = Math.round(s.credits * g.points * SCALE);
          const nextKey = sumKey + delta;
          nextProb.set(nextKey, (nextProb.get(nextKey) ?? 0) + p * gpProb);
        }
      }
      probDp = nextProb;
    }
  }

  const sortedKeys = Array.from(uniformDp.keys()).sort((a, b) => a - b);
  let totalCount = 0n;
  for (const key of sortedKeys) {
    totalCount += uniformDp.get(key)!;
  }

  const getWeightedPointsAtRank = (targetRankZeroIndexed: bigint): number => {
    let cumulative = 0n;
    for (const key of sortedKeys) {
      const c = uniformDp.get(key)!;
      if (cumulative + c > targetRankZeroIndexed) {
        return key / SCALE;
      }
      cumulative += c;
    }
    return sortedKeys[sortedKeys.length - 1] / SCALE;
  };

  let medianWeightedPoints = 0;
  if (totalCount > 0n) {
    if (totalCount % 2n === 1n) {
      medianWeightedPoints = getWeightedPointsAtRank(totalCount / 2n);
    } else {
      const left = getWeightedPointsAtRank(totalCount / 2n - 1n);
      const right = getWeightedPointsAtRank(totalCount / 2n);
      medianWeightedPoints = (left + right) / 2;
    }
  }

  const medianSgpa = medianWeightedPoints / totalCredits;

  const prevValid =
    semesterNumber === 1 || validatePreviousRecord(semesterNumber, previousCgpa, previousCredits).isValid;

  const toCgpa = (wp: number): number | null => {
    if (semesterNumber === 1) {
      return wp / totalCredits;
    }
    if (!prevValid || previousCgpa === null || previousCredits === null) {
      return null;
    }
    return (previousCgpa * previousCredits + wp) / (previousCredits + totalCredits);
  };

  const medianCgpa = toCgpa(medianWeightedPoints);

  let probWeightedSgpa: number | null = null;
  let probWeightedCgpa: number | null = null;
  if (hasExplicitProbabilities) {
    let expectedWp = 0;
    for (const [sumKey, p] of probDp.entries()) {
      expectedWp += (sumKey / SCALE) * p;
    }
    probWeightedSgpa = expectedWp / totalCredits;
    probWeightedCgpa = toCgpa(expectedWp);
  }

  // Build histogram entries using explicit probability distribution if provided, else uniform
  const totalCountNum = Number(totalCount);
  const sgpaEntries: Array<{ value: number; prob: number; count: number }> = [];
  const cgpaEntries: Array<{ value: number; prob: number; count: number }> = [];

  const keysForHist = hasExplicitProbabilities
    ? Array.from(probDp.keys()).sort((a, b) => a - b)
    : sortedKeys;

  for (const key of keysForHist) {
    const wp = key / SCALE;
    const sgpaVal = wp / totalCredits;
    const countVal = Number(uniformDp.get(key) ?? 0n);
    const probVal = hasExplicitProbabilities
      ? (probDp.get(key) ?? 0)
      : totalCountNum > 0
        ? countVal / totalCountNum
        : 0;
    sgpaEntries.push({ value: sgpaVal, prob: probVal, count: countVal });

    const cgpaVal = toCgpa(wp);
    if (cgpaVal !== null) {
      cgpaEntries.push({ value: cgpaVal, prob: probVal, count: countVal });
    }
  }

  return {
    minSgpa: minCalc.sgpa,
    maxSgpa: maxCalc.sgpa,
    medianSgpa,
    expectedSgpa: likelyCalc.sgpa,
    probWeightedSgpa,
    minCgpa: minCalc.updatedCgpa,
    maxCgpa: maxCalc.updatedCgpa,
    medianCgpa,
    expectedCgpa: likelyCalc.updatedCgpa,
    probWeightedCgpa,
    totalCombinations: totalCount.toString(),
    hasExplicitProbabilities,
    sgpaHistogram: buildHistogramFromEntries(sgpaEntries, 8),
    cgpaHistogram: buildHistogramFromEntries(cgpaEntries, 8),
  };
}

export function computeSensitivityAnalysis(
  subjects: SubjectRecord[],
  gradeScale: GradeDefinition[],
  semesterNumber: number,
  previousCgpa: number | null,
  previousCredits: number | null,
  gradeOverrideMap?: Record<string, string>
): SensitivityItem[] {
  const validSubjects = subjects.filter((s) => !Number.isNaN(s.credits) && s.credits > 0);
  const totalSemCredits = validSubjects.reduce((sum, s) => sum + s.credits, 0);
  if (totalSemCredits <= 0) return [];

  const prevValid =
    semesterNumber > 1 && validatePreviousRecord(semesterNumber, previousCgpa, previousCredits).isValid;
  const totalCumulativeCredits =
    semesterNumber === 1
      ? totalSemCredits
      : prevValid && previousCredits !== null
        ? previousCredits + totalSemCredits
        : null;

  const sortedAsc = [...gradeScale].sort((a, b) => a.points - b.points);
  const ptsAPlus = getGradePoints('A+', gradeScale);
  const ptsA = getGradePoints('A', gradeScale);
  const ptsBPlus = getGradePoints('B+', gradeScale);

  const items: SensitivityItem[] = validSubjects.map((s) => {
    const currentGrade =
      (gradeOverrideMap && gradeOverrideMap[s.id]) || s.actualGradeLabel || s.likelyGradeLabel;
    const currentIdx = sortedAsc.findIndex((g) => g.label === currentGrade);
    const nextGradeDef = currentIdx >= 0 && currentIdx < sortedAsc.length - 1 ? sortedAsc[currentIdx + 1] : null;
    const currentPts = currentIdx >= 0 ? sortedAsc[currentIdx].points : getGradePoints(currentGrade, gradeScale);
    const pointGain = nextGradeDef ? nextGradeDef.points - currentPts : 0;

    const sgpaDeltaNext = (s.credits * pointGain) / totalSemCredits;
    const cgpaDeltaNext =
      totalCumulativeCredits !== null && totalCumulativeCredits > 0
        ? (s.credits * pointGain) / totalCumulativeCredits
        : null;

    return {
      subjectId: s.id,
      name: s.name,
      credits: s.credits,
      currentGrade,
      nextGrade: nextGradeDef ? nextGradeDef.label : null,
      sgpaDeltaNext,
      cgpaDeltaNext,
      sgpaDeltaAtoAPlus: (s.credits * Math.max(0, ptsAPlus - ptsA)) / totalSemCredits,
      sgpaDeltaBPlusToA: (s.credits * Math.max(0, ptsA - ptsBPlus)) / totalSemCredits,
    };
  });

  return items.sort((a, b) => {
    if (b.sgpaDeltaNext !== a.sgpaDeltaNext) return b.sgpaDeltaNext - a.sgpaDeltaNext;
    return b.credits - a.credits;
  });
}

export function computeTargetFinalProjection(
  targetFinalCgpa: number,
  distribution: ExactDistributionResult,
  currentSemesterCredits: number,
  previousCredits: number,
  remainingCredits: number,
  gradeScale: GradeDefinition[]
): TargetProjectionResult {
  const maxScalePoints = gradeScale.length > 0 ? Math.max(...gradeScale.map((g) => g.points)) : 10;
  const currentTotalCreditsAfterSem = previousCredits + currentSemesterCredits;
  const projectedFinalCredits = currentTotalCreditsAfterSem + Math.max(0, remainingCredits);

  const buildPath = (label: string, afterSemCgpa: number | null): TargetOutcomePath => {
    if (remainingCredits <= 0) {
      return {
        label,
        afterSemCgpa,
        requiredFutureAvgSgpa: null,
        tier: 'final-semester',
      };
    }
    if (afterSemCgpa === null || currentTotalCreditsAfterSem <= 0) {
      return {
        label,
        afterSemCgpa,
        requiredFutureAvgSgpa: null,
        tier: 'moderate',
      };
    }

    const totalTargetPoints = targetFinalCgpa * projectedFinalCredits;
    const accumulatedPoints = afterSemCgpa * currentTotalCreditsAfterSem;
    const reqAvg = (totalTargetPoints - accumulatedPoints) / remainingCredits;

    let tier: TargetDifficultyTier;
    if (reqAvg > maxScalePoints + 1e-9) {
      tier = 'impossible';
    } else if (reqAvg <= 0) {
      tier = 'achieved';
    } else if (reqAvg >= maxScalePoints * 0.92) {
      tier = 'ambitious';
    } else if (reqAvg >= maxScalePoints * 0.78) {
      tier = 'moderate';
    } else {
      tier = 'comfortable';
    }

    return {
      label,
      afterSemCgpa,
      requiredFutureAvgSgpa: reqAvg,
      tier,
    };
  };

  return {
    targetFinalCgpa,
    currentTotalCreditsAfterSem,
    remainingCredits: Math.max(0, remainingCredits),
    projectedFinalCredits,
    minPath: buildPath('If Min Sem Outcome', distribution.minCgpa),
    medianPath: buildPath('If Median Sem Outcome', distribution.medianCgpa),
    maxPath: buildPath('If Max Sem Outcome', distribution.maxCgpa),
  };
}
