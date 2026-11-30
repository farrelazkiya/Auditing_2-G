import {
  AuditRiskParams,
  ComputedAuditResults,
  ConfirmationCase,
  PlacedModule,
  SamplingMethodology,
  StratumRow,
} from '../types/audit';

/**
 * Pure audit mathematics engine implementing Chapter 17 Arens et al.
 * Computes Audit Risk Model (PDR, ARIA), Nonstatistical Stratified Projection,
 * Monetary Unit Sampling (MUS) Upper Bound, and Variables Difference Estimation.
 */
export function computeAuditResults(
  methodology: SamplingMethodology,
  params: AuditRiskParams,
  strata: StratumRow[],
  confirmations: ConfirmationCase[],
  placedModules: PlacedModule[],
  activeActions: number[]
): ComputedAuditResults {
  // Count placed builder modules effects
  const builderSampleBoost = placedModules
    .filter((m) => m.type === 'sample_booster')
    .length * 4;
  const builderDetectionBoost = Math.min(
    0.12,
    placedModules.filter((m) => m.type === 'analytical_array').length * 0.03
  );
  const builderAdjustmentCredit =
    placedModules.filter((m) => m.type === 'adjustment_terminal').length * 1200;
  const strataPillarsCount = placedModules.filter(
    (m) => m.type === 'strata_pillar'
  ).length;
  const cutoffGatesCount = placedModules.filter(
    (m) => m.type === 'cutoff_gate'
  ).length;

  // 1. Audit Risk Model: PDR = AAR / (IR * CR)
  const rawPdr =
    params.acceptableAuditRisk /
    Math.max(0.05, params.inherentRisk * params.controlRisk);
  const pdr = Math.min(0.95, Math.max(0.02, rawPdr));

  // ARIA moves monotonically with PDR and STOT/analytical support
  const aria = Math.min(
    0.5,
    Math.max(
      0.02,
      Number((pdr * 0.45 + params.stotAdjustment + builderDetectionBoost).toFixed(3))
    )
  );
  const confidenceLevel = 1 - aria;

  // Poisson Reliability Factor approximation for zero/low misstatements: -ln(ARIA)
  const confidenceFactor = Number(
    Math.max(0.7, -Math.log(Math.max(0.01, aria))).toFixed(2)
  );

  // Total book value from strata
  const totalPopBook = strata.reduce((acc, s) => acc + s.populationBookValue, 0);
  const totalPopCount = strata.reduce((acc, s) => acc + s.populationCount, 0);

  // Confirmation reconciliation metrics
  const reviewed = confirmations.filter(
    (c) => c.userClassification !== 'unreviewed'
  );
  const timingDiffs = confirmations.filter(
    (c) => c.userClassification === 'timing_difference'
  );
  const factualCases = confirmations.filter(
    (c) => c.userClassification === 'factual_misstatement'
  );
  const netConfirmedFactualMisstatement = factualCases.reduce(
    (acc, c) => acc + (c.bookValue - c.confirmedOrAuditedValue),
    0
  );

  // Effective adjustments from Action #4 (Client Adjustment) + Builder Adjustment Terminals
  const totalAdjustmentReduction =
    params.clientAdjustmentApplied + builderAdjustmentCredit;

  // Effective sample expansion from Action #2 or Builder Sample Booster
  const expansionMultiplier =
    params.sampleExpansionFactor +
    (activeActions.includes(2) ? 0.35 : 0);

  // 2. Nonstatistical Stratified Sampling (Hillsburg Table 17-1 logic)
  const nonstatStrata = strata.map((s) => {
    const adjustedSampleCount = s.is100Percent
      ? s.sampleCount
      : Math.min(
          s.populationCount,
          Math.round(
            s.sampleCount * expansionMultiplier +
              (s.id === 'stratum-3' ? builderSampleBoost * 0.5 : builderSampleBoost * 0.25)
          )
        );
    const expandedRatio =
      s.sampleCount > 0 ? adjustedSampleCount / s.sampleCount : 1;
    const effectiveSampleBook = s.is100Percent
      ? s.populationBookValue
      : Math.min(
          s.populationBookValue,
          Math.round(s.sampleBookValue * expandedRatio)
        );

    // Apply client adjustments proportionally to factual misstatements in non-100% or stratum-1
    const rawMisstatement = s.sampleMisstatement;
    const pointEstimate =
      effectiveSampleBook > 0
        ? Math.round(
            (rawMisstatement / Math.max(1, effectiveSampleBook)) *
              s.populationBookValue
          )
        : 0;

    return {
      ...s,
      sampleCount: adjustedSampleCount,
      sampleBookValue: effectiveSampleBook,
      pointEstimate,
    };
  });

  const rawNonstatPointEstimate = nonstatStrata.reduce(
    (acc, s) => acc + s.pointEstimate,
    0
  );
  const nonstatPointEstimate = Math.max(
    0,
    rawNonstatPointEstimate - totalAdjustmentReduction
  );
  const nonstatAllowance = params.tolerableMisstatement - nonstatPointEstimate;

  // 3. Monetary Unit Sampling (MUS)
  const effectiveTM = Math.max(2000, params.tolerableMisstatement);
  const samplingInterval = Math.max(
    500,
    Math.round(effectiveTM / confidenceFactor)
  );
  const musSampleSize = Math.max(
    8,
    Math.round(
      (totalPopBook / samplingInterval) *
        (1 + params.estimatedMisstatement / effectiveTM) *
        expansionMultiplier
    ) + builderSampleBoost
  );

  const musBasicPrecision = Math.round(confidenceFactor * samplingInterval);

  // Tainting from strata sample misstatements (positive overstatements drive MUS upper bound)
  const positiveOverstatements = nonstatStrata
    .filter((s) => s.sampleMisstatement > 0)
    .map((s) => {
      const tainting = Math.min(
        1,
        s.sampleMisstatement / Math.max(1, s.sampleBookValue)
      );
      return {
        tainting,
        projected: s.is100Percent
          ? s.sampleMisstatement
          : Math.round(tainting * samplingInterval * 2.2),
      };
    });

  const rawMusProjected = positiveOverstatements.reduce(
    (acc, item) => acc + item.projected,
    0
  );
  const musProjectedMisstatement = Math.max(
    0,
    rawMusProjected - totalAdjustmentReduction
  );
  // Incremental allowance for tainting > 0
  const musIncrementalAllowance =
    musProjectedMisstatement > 0
      ? Math.round(musProjectedMisstatement * (0.28 / expansionMultiplier))
      : 0;

  const musUpperBound =
    musBasicPrecision + musProjectedMisstatement + musIncrementalAllowance;

  // 4. Variables Sampling (Difference Estimation)
  const totalSampleItems = Math.max(
    6,
    nonstatStrata.reduce((acc, s) => acc + s.sampleCount, 0)
  );
  const netSampleMisstatement = nonstatStrata.reduce(
    (acc, s) => acc + s.sampleMisstatement,
    0
  );
  const varMeanDifference = Number(
    (netSampleMisstatement / totalSampleItems).toFixed(2)
  );
  const rawVarPointEstimate = Math.round(totalPopCount * varMeanDifference);
  const varPointEstimate = Math.max(
    0,
    rawVarPointEstimate - totalAdjustmentReduction
  );

  // Standard deviation scales down slightly with extra strata pillars & cutoff gates
  const baseSD = 1480 * Math.max(0.65, 1 - strataPillarsCount * 0.08 - cutoffGatesCount * 0.04);
  const varStdDev = Math.round(baseSD);

  // Z-score for ARIA (one-sided / two-sided normal approx)
  const zAria =
    aria <= 0.05 ? 1.96 : aria <= 0.1 ? 1.645 : aria <= 0.2 ? 1.28 : 1.04;
  const fpc = Math.sqrt(
    Math.max(0.05, (totalPopCount - Math.min(totalPopCount - 1, totalSampleItems)) / Math.max(1, totalPopCount))
  );
  const varPrecision = Math.round(
    zAria * totalPopCount * (varStdDev / Math.sqrt(totalSampleItems)) * fpc
  );
  const varUpperLimit = varPointEstimate + varPrecision;
  const varLowerLimit = varPointEstimate - varPrecision;

  // Recommended sample size based on active methodology
  const zArir = params.arir <= 0.05 ? 1.96 : params.arir <= 0.1 ? 1.645 : 1.28;
  const variablesRecommendedN = Math.min(
    totalPopCount,
    Math.max(
      10,
      Math.round(
        Math.pow(
          (totalPopCount * (zAria + zArir) * varStdDev) /
            Math.max(2500, params.tolerableMisstatement - params.estimatedMisstatement),
          2
        )
      )
    )
  );

  const nonstatRecommendedN = Math.max(
    12,
    Math.min(
      totalPopCount,
      Math.round(
        (totalPopBook / Math.max(3000, params.tolerableMisstatement)) *
          confidenceFactor *
          0.65
      )
    )
  );

  const recommendedSampleSize =
    methodology === 'mus'
      ? musSampleSize
      : methodology === 'variables'
      ? variablesRecommendedN
      : nonstatRecommendedN;

  const effectiveSampleSize =
    methodology === 'mus' ? musSampleSize : totalSampleItems;

  // Active methodology evaluation vs Tolerable Misstatement
  let activePrimaryMetricLabel = 'Point Estimate Salah Saji';
  let activePrimaryMetricValue = nonstatPointEstimate;
  let activeThresholdLabel = 'Batas Tolerable Misstatement (TM)';

  if (methodology === 'mus') {
    activePrimaryMetricLabel = 'Upper Misstatement Bound (UMB)';
    activePrimaryMetricValue = musUpperBound;
  } else if (methodology === 'variables') {
    activePrimaryMetricLabel = 'Batas Atas Keyakinan (D̂ + A)';
    activePrimaryMetricValue = Math.max(
      Math.abs(varUpperLimit),
      Math.abs(varLowerLimit)
    );
  }

  const activeMarginToTM = params.tolerableMisstatement - activePrimaryMetricValue;
  const isAccepted = activePrimaryMetricValue <= params.tolerableMisstatement;

  return {
    pdr,
    aria,
    confidenceLevel,
    confidenceFactor,
    recommendedSampleSize,
    effectiveSampleSize,
    samplingInterval,
    nonstatStrata,
    nonstatPointEstimate,
    nonstatAllowance,
    musBasicPrecision,
    musProjectedMisstatement,
    musIncrementalAllowance,
    musUpperBound,
    varMeanDifference,
    varPointEstimate,
    varStdDev,
    varPrecision,
    varUpperLimit,
    varLowerLimit,
    activePrimaryMetricLabel,
    activePrimaryMetricValue,
    activeThresholdLabel,
    activeMarginToTM,
    isAccepted,
    totalConfirmationsReviewed: reviewed.length,
    timingDifferencesCount: timingDiffs.length,
    factualMisstatementsCount: factualCases.length,
    netConfirmedFactualMisstatement,
    builderSampleBoost,
    builderDetectionBoost,
    builderAdjustmentCredit,
  };
}

export function formatCurrency(value: number): string {
  const abs = Math.abs(Math.round(value));
  const formatted = abs.toLocaleString('en-US');
  return value < 0 ? `$(${formatted})` : `$${formatted}`;
}
