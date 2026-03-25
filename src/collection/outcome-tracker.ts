/**
 * @module OutcomeTracker
 * @description Tracks case outcomes tied to experiment variants, enabling
 * measurement of real-world impact rather than just engagement metrics.
 */

import { v4 as uuid } from 'uuid';
import type { Outcome } from '../types';

/**
 * OutcomeTracker records case outcomes linked to experiment assignments.
 */
export class OutcomeTracker {
  private outcomes: Outcome[] = [];

  /**
   * Record a case outcome.
   * @param experimentId - The experiment ID
   * @param variantId - The variant the user was in
   * @param userId - The user ID
   * @param outcomeType - Type of outcome (e.g., 'case_resolved', 'filing_accepted')
   * @param outcomeData - Structured outcome data
   * @param caseId - Optional case identifier
   */
  record(
    experimentId: string,
    variantId: string,
    userId: string,
    outcomeType: string,
    outcomeData: Record<string, unknown>,
    caseId?: string
  ): Outcome {
    const outcome: Outcome = {
      id: uuid(),
      experimentId,
      variantId,
      userId,
      caseId,
      outcomeType,
      outcomeData,
      recordedAt: new Date().toISOString(),
    };
    this.outcomes.push(outcome);
    return outcome;
  }

  /**
   * Query outcomes for an experiment.
   * @param experimentId - The experiment ID
   * @param outcomeType - Optional type filter
   */
  query(experimentId: string, outcomeType?: string): Outcome[] {
    return this.outcomes.filter(
      (o) =>
        o.experimentId === experimentId &&
        (!outcomeType || o.outcomeType === outcomeType)
    );
  }

  /**
   * Get outcomes grouped by variant for analysis.
   * @param experimentId - The experiment ID
   */
  byVariant(experimentId: string): Record<string, Outcome[]> {
    const grouped: Record<string, Outcome[]> = {};
    for (const outcome of this.outcomes) {
      if (outcome.experimentId !== experimentId) continue;
      if (!grouped[outcome.variantId]) grouped[outcome.variantId] = [];
      grouped[outcome.variantId].push(outcome);
    }
    return grouped;
  }
}
