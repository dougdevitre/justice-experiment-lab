/**
 * @module AssignmentEngine
 * @description Routes users to experiment variants using pluggable strategies
 * (random, stratified, cohort). Ensures consistent assignment and prevents
 * reassignment of already-enrolled users.
 */

import { v4 as uuid } from 'uuid';
import type {
  Assignment,
  AssignmentConfig,
  AssignmentContext,
  Experiment,
  Variant,
} from '../types';

/**
 * AssignmentEngine assigns users to experiment variants.
 * Supports random, stratified, and cohort-based assignment.
 *
 * @example
 * ```typescript
 * const engine = new AssignmentEngine({ strategy: 'stratified', stratifyBy: ['language'] });
 * const assignment = engine.assign(experiment, userId, {
 *   demographics: { language: 'es', caseType: 'family' }
 * });
 * console.log(assignment.variantId);
 * ```
 */
export class AssignmentEngine {
  private config: AssignmentConfig;
  private assignments: Map<string, Assignment> = new Map();

  constructor(config: AssignmentConfig) {
    this.config = config;
  }

  /**
   * Assign a user to a variant in an experiment.
   * Returns existing assignment if user is already enrolled.
   *
   * @param experiment - The experiment to assign within
   * @param userId - The user to assign
   * @param context - Optional demographic/cohort context for stratification
   * @returns The assignment record
   */
  assign(
    experiment: Experiment,
    userId: string,
    context?: AssignmentContext
  ): Assignment {
    const key = this.assignmentKey(experiment.id, userId);
    const existing = this.assignments.get(key);
    if (existing) return existing;

    if (experiment.status !== 'active') {
      throw new Error(
        `Cannot assign to experiment '${experiment.name}' — status is '${experiment.status}'`
      );
    }

    let variant: Variant;

    switch (this.config.strategy) {
      case 'stratified':
        variant = this.stratifiedAssign(experiment, userId, context);
        break;
      case 'cohort':
        variant = this.cohortAssign(experiment, context);
        break;
      case 'deterministic':
        variant = this.deterministicAssign(experiment, userId);
        break;
      case 'random':
      default:
        variant = this.randomAssign(experiment);
        break;
    }

    const assignment: Assignment = {
      id: uuid(),
      experimentId: experiment.id,
      variantId: variant.id,
      userId,
      strategy: this.config.strategy,
      demographics: context?.demographics,
      assignedAt: new Date().toISOString(),
    };

    this.assignments.set(key, assignment);
    return assignment;
  }

  /**
   * Look up an existing assignment for a user in an experiment.
   * @param experimentId - The experiment ID
   * @param userId - The user ID
   * @returns The assignment if found, undefined otherwise
   */
  getAssignment(experimentId: string, userId: string): Assignment | undefined {
    return this.assignments.get(this.assignmentKey(experimentId, userId));
  }

  /**
   * Count assignments per variant for an experiment.
   * @param experimentId - The experiment ID
   * @returns Map of variant ID to assignment count
   */
  getVariantCounts(experimentId: string): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const assignment of this.assignments.values()) {
      if (assignment.experimentId === experimentId) {
        counts[assignment.variantId] = (counts[assignment.variantId] ?? 0) + 1;
      }
    }
    return counts;
  }

  /**
   * Pure random assignment based on variant weights.
   * @param experiment - The experiment with weighted variants
   * @returns Selected variant
   */
  private randomAssign(experiment: Experiment): Variant {
    const roll = Math.random();
    let cumulative = 0;

    for (const variant of experiment.variants) {
      cumulative += variant.weight;
      if (roll <= cumulative) {
        return variant;
      }
    }

    // Fallback to last variant (handles floating-point edge case)
    return experiment.variants[experiment.variants.length - 1];
  }

  /**
   * Stratified assignment that balances across demographic groups.
   * Assigns to the variant that is most underrepresented in the user's stratum.
   *
   * @param experiment - The experiment
   * @param userId - The user being assigned
   * @param context - Demographic context for stratification
   * @returns Selected variant
   */
  private stratifiedAssign(
    experiment: Experiment,
    userId: string,
    context?: AssignmentContext
  ): Variant {
    if (!context?.demographics || !this.config.stratifyBy?.length) {
      return this.randomAssign(experiment);
    }

    // Build stratum key from relevant demographic attributes
    const stratumKey = this.config.stratifyBy
      .map((attr) => `${attr}:${context.demographics?.[attr] ?? 'unknown'}`)
      .join('|');

    // Count existing assignments in this stratum per variant
    const stratumCounts: Record<string, number> = {};
    for (const variant of experiment.variants) {
      stratumCounts[variant.id] = 0;
    }

    for (const assignment of this.assignments.values()) {
      if (assignment.experimentId !== experiment.id) continue;

      const assignmentStratumKey = this.config.stratifyBy
        .map((attr) => `${attr}:${assignment.demographics?.[attr] ?? 'unknown'}`)
        .join('|');

      if (assignmentStratumKey === stratumKey) {
        stratumCounts[assignment.variantId] =
          (stratumCounts[assignment.variantId] ?? 0) + 1;
      }
    }

    // Assign to the variant most underrepresented relative to its target weight
    let bestVariant = experiment.variants[0];
    let bestRatio = Infinity;

    for (const variant of experiment.variants) {
      const count = stratumCounts[variant.id] ?? 0;
      const ratio = count / variant.weight;
      if (ratio < bestRatio) {
        bestRatio = ratio;
        bestVariant = variant;
      }
    }

    return bestVariant;
  }

  /**
   * Cohort-based assignment where all users in a cohort get the same variant.
   * @param experiment - The experiment
   * @param context - Must include cohortId
   * @returns Selected variant
   */
  private cohortAssign(
    experiment: Experiment,
    context?: AssignmentContext
  ): Variant {
    if (!context?.cohortId) {
      return this.randomAssign(experiment);
    }

    // Deterministic hash based on cohort ID
    const hash = this.simpleHash(context.cohortId + experiment.id);
    const index = hash % experiment.variants.length;
    return experiment.variants[index];
  }

  /**
   * Deterministic assignment based on a hash of user ID.
   * Guarantees same user always gets same variant without storing state.
   * @param experiment - The experiment
   * @param userId - The user ID
   * @returns Selected variant
   */
  private deterministicAssign(
    experiment: Experiment,
    userId: string
  ): Variant {
    const hash = this.simpleHash(userId + experiment.id);
    const normalized = (hash % 10000) / 10000;
    let cumulative = 0;

    for (const variant of experiment.variants) {
      cumulative += variant.weight;
      if (normalized <= cumulative) {
        return variant;
      }
    }

    return experiment.variants[experiment.variants.length - 1];
  }

  /**
   * Generate a composite key for lookups.
   */
  private assignmentKey(experimentId: string, userId: string): string {
    return `${experimentId}:${userId}`;
  }

  /**
   * Simple string hash for deterministic assignment.
   * @param str - Input string
   * @returns Positive integer hash
   */
  private simpleHash(str: string): number {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 33) ^ str.charCodeAt(i);
    }
    return Math.abs(hash);
  }
}
