/**
 * @module HypothesisTracker
 * @description Tracks experiment hypotheses, validates them against results,
 * and maintains a record of what was expected vs. what was observed.
 */

/** Hypothesis status */
export type HypothesisStatus = 'pending' | 'supported' | 'rejected' | 'inconclusive';

/** A tracked hypothesis */
export interface Hypothesis {
  id: string;
  experimentId: string;
  statement: string;
  nullHypothesis: string;
  status: HypothesisStatus;
  expectedEffect: string;
  observedEffect?: string;
  createdAt: string;
  evaluatedAt?: string;
}

/**
 * HypothesisTracker manages experiment hypotheses and their evaluation.
 */
export class HypothesisTracker {
  private hypotheses: Map<string, Hypothesis> = new Map();

  /**
   * Define a hypothesis for an experiment.
   * @param experimentId - The experiment ID
   * @param statement - The hypothesis statement (e.g., "Fewer fields increase completion")
   * @param expectedEffect - Expected direction and magnitude
   * @returns The created hypothesis
   */
  define(experimentId: string, statement: string, expectedEffect: string): Hypothesis {
    const hypothesis: Hypothesis = {
      id: `hyp_${Date.now()}`,
      experimentId,
      statement,
      nullHypothesis: `No difference between variants for: ${statement}`,
      status: 'pending',
      expectedEffect,
      createdAt: new Date().toISOString(),
    };
    this.hypotheses.set(hypothesis.id, hypothesis);
    return hypothesis;
  }

  /**
   * Evaluate a hypothesis against analysis results.
   * @param hypothesisId - The hypothesis to evaluate
   * @param pValue - The p-value from analysis
   * @param effectDirection - Positive or negative effect observed
   * @param alpha - Significance level
   */
  evaluate(hypothesisId: string, pValue: number, effectDirection: number, alpha: number = 0.05): Hypothesis {
    const hypothesis = this.hypotheses.get(hypothesisId);
    if (!hypothesis) throw new Error(`Hypothesis not found: ${hypothesisId}`);

    if (pValue >= alpha) {
      hypothesis.status = 'inconclusive';
    } else if (effectDirection > 0) {
      hypothesis.status = 'supported';
    } else {
      hypothesis.status = 'rejected';
    }

    hypothesis.observedEffect = `p=${pValue.toFixed(4)}, direction=${effectDirection > 0 ? 'positive' : 'negative'}`;
    hypothesis.evaluatedAt = new Date().toISOString();
    this.hypotheses.set(hypothesisId, hypothesis);
    return hypothesis;
  }

  /**
   * Get all hypotheses for an experiment.
   * @param experimentId - The experiment ID
   */
  getByExperiment(experimentId: string): Hypothesis[] {
    return Array.from(this.hypotheses.values()).filter(
      (h) => h.experimentId === experimentId
    );
  }
}
