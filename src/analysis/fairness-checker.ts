/**
 * @module FairnessChecker
 * @description Ensures experiments don't create disparate impact across
 * protected demographic groups. Implements the four-fifths rule and
 * generates remediation recommendations.
 */

import type {
  Assignment,
  ExperimentEvent,
  FairnessReport,
  FairnessAttributeResult,
} from '../types';

/** Configuration for fairness analysis */
export interface FairnessConfig {
  /** Disparate impact ratio threshold (default: 0.8, the four-fifths rule) */
  disparateImpactThreshold?: number;
  /** Protected attributes to check */
  protectedAttributes?: string[];
  /** Minimum group size to include in analysis */
  minimumGroupSize?: number;
}

/**
 * FairnessChecker analyzes experiment results for disparate impact
 * across protected demographic attributes. Uses the four-fifths rule
 * as the default threshold.
 *
 * @example
 * ```typescript
 * const checker = new FairnessChecker({
 *   protectedAttributes: ['race', 'language', 'income_level'],
 *   disparateImpactThreshold: 0.8
 * });
 * const report = checker.check(assignments, events, 'completion');
 * if (report.hasDisparateImpact) {
 *   console.warn('Experiment creates disparities — review required');
 * }
 * ```
 */
export class FairnessChecker {
  private config: FairnessConfig;

  constructor(config: FairnessConfig = {}) {
    this.config = {
      disparateImpactThreshold: config.disparateImpactThreshold ?? 0.8,
      protectedAttributes: config.protectedAttributes ?? [],
      minimumGroupSize: config.minimumGroupSize ?? 10,
    };
  }

  /**
   * Check experiment results for fairness across all protected attributes.
   *
   * @param assignments - All assignments in the experiment
   * @param outcomesByUser - Map of userId to numeric outcome value
   * @param metricName - The metric being evaluated for fairness
   * @returns FairnessReport with per-attribute analysis and overall score
   */
  check(
    assignments: Assignment[],
    outcomesByUser: Map<string, number>,
    metricName: string
  ): FairnessReport {
    const attributes = this.config.protectedAttributes ?? [];
    const attributeResults: FairnessAttributeResult[] = [];

    for (const attribute of attributes) {
      const result = this.checkAttribute(
        assignments,
        outcomesByUser,
        attribute
      );
      if (result) {
        attributeResults.push(result);
      }
    }

    const hasDisparateImpact = attributeResults.some(
      (r) => !r.passesFourFifthsRule
    );

    const overallScore =
      attributeResults.length > 0
        ? attributeResults.reduce((sum, r) => sum + r.disparateImpactRatio, 0) /
          attributeResults.length
        : 1.0;

    return {
      hasDisparateImpact,
      protectedAttributes: attributes,
      attributeResults,
      overallScore,
    };
  }

  /**
   * Analyze fairness for a single protected attribute.
   *
   * @param assignments - All experiment assignments
   * @param outcomesByUser - Map of userId to outcome value
   * @param attribute - The demographic attribute to analyze
   * @returns Analysis result for this attribute, or null if insufficient data
   */
  private checkAttribute(
    assignments: Assignment[],
    outcomesByUser: Map<string, number>,
    attribute: string
  ): FairnessAttributeResult | null {
    // Group assignments by attribute value
    const groups = new Map<string, { outcomes: number[] }>();

    for (const assignment of assignments) {
      const groupValue = assignment.demographics?.[attribute];
      if (!groupValue) continue;

      const outcome = outcomesByUser.get(assignment.userId);
      if (outcome === undefined) continue;

      if (!groups.has(groupValue)) {
        groups.set(groupValue, { outcomes: [] });
      }
      groups.get(groupValue)!.outcomes.push(outcome);
    }

    // Filter out groups below minimum size
    const validGroups = new Map<string, { outcomes: number[] }>();
    for (const [key, value] of groups) {
      if (value.outcomes.length >= this.config.minimumGroupSize!) {
        validGroups.set(key, value);
      }
    }

    if (validGroups.size < 2) return null;

    // Compute mean outcome per group
    const groupMetrics: Record<string, { mean: number; count: number }> = {};
    let maxMean = -Infinity;

    for (const [groupName, { outcomes }] of validGroups) {
      const mean = outcomes.reduce((s, v) => s + v, 0) / outcomes.length;
      groupMetrics[groupName] = { mean, count: outcomes.length };
      if (mean > maxMean) maxMean = mean;
    }

    // Compute disparate impact ratio (min group mean / max group mean)
    let minMean = Infinity;
    for (const { mean } of Object.values(groupMetrics)) {
      if (mean < minMean) minMean = mean;
    }

    const disparateImpactRatio = maxMean > 0 ? minMean / maxMean : 1.0;
    const passesFourFifthsRule =
      disparateImpactRatio >= this.config.disparateImpactThreshold!;

    const recommendation = passesFourFifthsRule
      ? undefined
      : this.generateRemediation(attribute, groupMetrics, disparateImpactRatio);

    return {
      attribute,
      groups: Array.from(validGroups.keys()),
      disparateImpactRatio,
      passesFourFifthsRule,
      groupMetrics,
      recommendation,
    };
  }

  /**
   * Generate remediation recommendation when disparate impact is detected.
   *
   * @param attribute - The affected attribute
   * @param groupMetrics - Per-group metrics
   * @param ratio - The disparate impact ratio
   * @returns Human-readable recommendation
   */
  private generateRemediation(
    attribute: string,
    groupMetrics: Record<string, { mean: number; count: number }>,
    ratio: number
  ): string {
    const entries = Object.entries(groupMetrics).sort(
      (a, b) => a[1].mean - b[1].mean
    );
    const lowest = entries[0];
    const highest = entries[entries.length - 1];

    return (
      `Disparate impact detected for '${attribute}' (ratio: ${ratio.toFixed(3)}). ` +
      `Group '${lowest[0]}' (mean: ${lowest[1].mean.toFixed(3)}, n=${lowest[1].count}) ` +
      `performs significantly worse than '${highest[0]}' ` +
      `(mean: ${highest[1].mean.toFixed(3)}, n=${highest[1].count}). ` +
      `Consider stratified analysis, targeted interventions, or halting the experiment.`
    );
  }

  /**
   * Quick check: does this experiment pass basic fairness criteria?
   *
   * @param assignments - All assignments
   * @param outcomesByUser - Outcomes map
   * @returns true if no disparate impact is detected
   */
  quickCheck(
    assignments: Assignment[],
    outcomesByUser: Map<string, number>
  ): boolean {
    const report = this.check(assignments, outcomesByUser, 'quick_check');
    return !report.hasDisparateImpact;
  }

  /**
   * Update protected attributes at runtime.
   * @param attributes - New list of protected attributes
   */
  setProtectedAttributes(attributes: string[]): void {
    this.config.protectedAttributes = attributes;
  }

  /**
   * Update disparate impact threshold at runtime.
   * @param threshold - New threshold (0-1)
   */
  setThreshold(threshold: number): void {
    if (threshold <= 0 || threshold > 1) {
      throw new Error('Threshold must be between 0 (exclusive) and 1 (inclusive)');
    }
    this.config.disparateImpactThreshold = threshold;
  }
}
