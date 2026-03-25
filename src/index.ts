/**
 * @module @justice-os/experiment-lab
 * @description A/B testing framework purpose-built for justice applications.
 * Run experiments on UI flows, messaging, and interventions with
 * fairness-aware statistical analysis.
 */

// Core experiment management
export { ExperimentManager } from './experiments/experiment-manager';
export { VariantManager } from './experiments/variant-manager';
export { HypothesisTracker } from './experiments/hypothesis-tracker';

// Assignment engine
export { AssignmentEngine } from './assignment/assignment-engine';
export { RandomAssigner } from './assignment/random-assigner';
export { StratifiedAssigner } from './assignment/stratified-assigner';
export { FeatureFlagManager } from './assignment/feature-flags';

// Data collection
export { EventCollector } from './collection/event-collector';
export { OutcomeTracker } from './collection/outcome-tracker';
export { SurveyCollector } from './collection/survey-collector';

// Analysis
export { StatsEngine } from './analysis/stats-engine';
export { FairnessChecker } from './analysis/fairness-checker';
export { ExperimentReport } from './analysis/report-generator';

// Types
export * from './types';
