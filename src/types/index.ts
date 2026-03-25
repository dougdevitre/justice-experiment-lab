/**
 * @module @justice-os/experiment-lab/types
 * @description Core type definitions for the Justice Experiment Lab.
 */

/** Experiment lifecycle states */
export type ExperimentStatus = 'draft' | 'review' | 'active' | 'paused' | 'completed' | 'stopped' | 'archived';

/** Metric measurement types */
export type MetricType = 'conversion' | 'continuous' | 'count' | 'duration' | 'categorical';

/** Assignment strategies */
export type AssignmentStrategy = 'random' | 'stratified' | 'cohort' | 'deterministic';

/** Statistical test types */
export type TestType = 'chi_squared' | 't_test' | 'mann_whitney' | 'z_test';

/**
 * Defines a single variant within an experiment.
 */
export interface Variant {
  /** Unique variant identifier */
  id: string;
  /** Human-readable variant name */
  name: string;
  /** What this variant changes */
  description?: string;
  /** Traffic allocation weight (0-1, all variants must sum to 1) */
  weight: number;
  /** Feature flag configuration for this variant */
  config?: Record<string, unknown>;
}

/**
 * Defines a metric to measure during the experiment.
 */
export interface ExperimentMetric {
  /** Metric identifier */
  name: string;
  /** How this metric is measured */
  type: MetricType;
  /** Whether this is the primary decision metric */
  primary: boolean;
  /** Aggregation method (mean, median, sum, count) */
  aggregation?: string;
  /** Minimum detectable effect size */
  minimumEffect?: number;
}

/**
 * Full experiment definition.
 */
export interface Experiment {
  /** Unique experiment identifier */
  id: string;
  /** Human-readable experiment name */
  name: string;
  /** What we expect to happen and why */
  hypothesis: string;
  /** Current lifecycle state */
  status: ExperimentStatus;
  /** Experiment variants including control */
  variants: Variant[];
  /** Metrics being measured */
  metrics: ExperimentMetric[];
  /** Target sample size for statistical power */
  sampleSize: number;
  /** Alpha level for significance (default: 0.05) */
  significanceLevel: number;
  /** Statistical power target (default: 0.8) */
  power: number;
  /** ISO timestamp of creation */
  createdAt: string;
  /** ISO timestamp when experiment went active */
  startedAt?: string;
  /** ISO timestamp when experiment concluded */
  endedAt?: string;
  /** Tags for categorization */
  tags?: string[];
  /** ID of the person who created the experiment */
  ownerId?: string;
}

/**
 * Input for creating a new experiment.
 */
export interface CreateExperimentInput {
  name: string;
  hypothesis: string;
  variants: Omit<Variant, 'id'>[];
  metrics: ExperimentMetric[];
  sampleSize: number;
  significanceLevel?: number;
  power?: number;
  tags?: string[];
  ownerId?: string;
}

/**
 * Records a user's assignment to a variant.
 */
export interface Assignment {
  /** Unique assignment ID */
  id: string;
  /** Which experiment */
  experimentId: string;
  /** Which variant the user was assigned to */
  variantId: string;
  /** The assigned user */
  userId: string;
  /** How the assignment was made */
  strategy: AssignmentStrategy;
  /** User demographics used for stratification */
  demographics?: Record<string, string>;
  /** ISO timestamp */
  assignedAt: string;
}

/**
 * Demographic context used for stratified assignment.
 */
export interface AssignmentContext {
  demographics?: Record<string, string>;
  caseType?: string;
  jurisdiction?: string;
  cohortId?: string;
}

/**
 * Configuration for the assignment engine.
 */
export interface AssignmentConfig {
  /** Which assignment strategy to use */
  strategy: AssignmentStrategy;
  /** For stratified: attributes to balance across */
  stratifyBy?: string[];
  /** Random seed for reproducibility */
  seed?: number;
}

/**
 * A tracked event during an experiment.
 */
export interface ExperimentEvent {
  id: string;
  experimentId: string;
  variantId: string;
  userId: string;
  eventName: string;
  properties?: Record<string, unknown>;
  timestamp: string;
}

/**
 * A tracked outcome (case result, completion, etc.).
 */
export interface Outcome {
  id: string;
  experimentId: string;
  variantId: string;
  userId: string;
  caseId?: string;
  outcomeType: string;
  outcomeData: Record<string, unknown>;
  recordedAt: string;
}

/**
 * Results of statistical analysis for a single metric.
 */
export interface MetricResult {
  metricName: string;
  controlMean: number;
  treatmentMean: number;
  absoluteDifference: number;
  relativeDifference: number;
  pValue: number;
  confidenceInterval: [number, number];
  effectSize: number;
  significant: boolean;
  testUsed: TestType;
  sampleSizeControl: number;
  sampleSizeTreatment: number;
}

/**
 * Full analysis result for an experiment.
 */
export interface AnalysisResult {
  experimentId: string;
  metricResults: MetricResult[];
  overallSignificant: boolean;
  pValue: number;
  effectSize: number;
  confidenceIntervalLow: number;
  confidenceIntervalHigh: number;
  fairnessReport?: FairnessReport;
  recommendation: 'ship' | 'iterate' | 'stop' | 'inconclusive';
  analyzedAt: string;
}

/**
 * Fairness analysis across protected attributes.
 */
export interface FairnessReport {
  hasDisparateImpact: boolean;
  protectedAttributes: string[];
  attributeResults: FairnessAttributeResult[];
  overallScore: number;
}

/**
 * Fairness result for a single protected attribute.
 */
export interface FairnessAttributeResult {
  attribute: string;
  groups: string[];
  disparateImpactRatio: number;
  passesFourFifthsRule: boolean;
  groupMetrics: Record<string, { mean: number; count: number }>;
  recommendation?: string;
}
