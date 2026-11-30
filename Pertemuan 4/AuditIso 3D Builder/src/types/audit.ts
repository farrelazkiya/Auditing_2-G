export type SamplingMethodology = 'nonstatistical' | 'mus' | 'variables';

export type StationId =
  | 'risk-core'
  | 'population-vault'
  | 'methodology-gantry'
  | 'confirmation-hub'
  | 'decision-monument'
  | 'action-annex';

export type CameraPreset = 'iso-ne' | 'iso-nw' | 'top' | 'side';

export type BuilderModuleType =
  | 'confirmation_node'
  | 'analytical_array'
  | 'sample_booster'
  | 'cutoff_gate'
  | 'adjustment_terminal'
  | 'strata_pillar';

export interface PlacedModule {
  id: string;
  type: BuilderModuleType;
  gridX: number;
  gridZ: number;
  rotationStep: number; // 0..3 -> 0, 90, 180, 270 deg
  label: string;
  createdAt: number;
}

export interface BuilderModuleSpec {
  type: BuilderModuleType;
  name: string;
  shortLabel: string;
  phase: string;
  description: string;
  effectSummary: string;
  accentHex: string;
}

export interface AuditRiskParams {
  inherentRisk: number; // 0.20 to 1.00
  controlRisk: number; // 0.15 to 1.00
  acceptableAuditRisk: number; // 0.01 to 0.10
  stotAdjustment: number; // -0.05 to +0.10 effect on ARIA
  arir: number; // 0.05 to 0.25 (Alpha risk)
  tolerableMisstatement: number; // default $15,000
  estimatedMisstatement: number; // default $2,500
  populationBookValue: number; // default $207,295
  populationAccounts: number; // default 40
  sampleExpansionFactor: number; // 1.0 default, >1 when expanded
  clientAdjustmentApplied: number; // $ adjusted by client
}

export interface StratumRow {
  id: string;
  name: string;
  criteria: string;
  populationBookValue: number;
  populationCount: number;
  sampleBookValue: number;
  sampleCount: number;
  sampleMisstatement: number; // positive = overstatement, negative = understatement
  is100Percent: boolean;
}

export interface ConfirmationCase {
  id: string;
  accountCode: string;
  customerName: string;
  stratumId: string;
  bookValue: number;
  confirmedOrAuditedValue: number;
  evidenceNote: string;
  trueCategory: 'valid' | 'timing_difference' | 'factual_misstatement';
  userClassification: 'unreviewed' | 'valid' | 'timing_difference' | 'factual_misstatement';
  clearingDate?: string;
}

export interface AuditStepInfo {
  step: number;
  phase: 1 | 2 | 3;
  phaseTitle: string;
  title: string;
  stationId: StationId;
  summary: string;
  nonstatNote: string;
  musNote: string;
  variablesNote: string;
}

export interface AlternativeActionInfo {
  id: number;
  title: string;
  shortName: string;
  description: string;
  actionLabel: string;
  isExecutable: boolean;
}

export interface ComputedAuditResults {
  pdr: number;
  aria: number;
  confidenceLevel: number;
  confidenceFactor: number;
  recommendedSampleSize: number;
  effectiveSampleSize: number;
  samplingInterval: number;
  // Nonstatistical
  nonstatStrata: Array<StratumRow & { pointEstimate: number }>;
  nonstatPointEstimate: number;
  nonstatAllowance: number;
  // MUS
  musBasicPrecision: number;
  musProjectedMisstatement: number;
  musIncrementalAllowance: number;
  musUpperBound: number;
  // Variables (Difference Estimation)
  varMeanDifference: number;
  varPointEstimate: number;
  varStdDev: number;
  varPrecision: number;
  varUpperLimit: number;
  varLowerLimit: number;
  // Active methodology summary
  activePrimaryMetricLabel: string;
  activePrimaryMetricValue: number;
  activeThresholdLabel: string;
  activeMarginToTM: number;
  isAccepted: boolean;
  // Confirmation reconciliation stats
  totalConfirmationsReviewed: number;
  timingDifferencesCount: number;
  factualMisstatementsCount: number;
  netConfirmedFactualMisstatement: number;
  // Builder bonus effects
  builderSampleBoost: number;
  builderDetectionBoost: number;
  builderAdjustmentCredit: number;
}
