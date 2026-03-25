/**
 * @module VariantManager
 * @description Manages variant definitions, weights, and validation within experiments.
 */

import { v4 as uuid } from 'uuid';
import type { Variant } from '../types';

/**
 * VariantManager handles creation, weighting, and validation of experiment variants.
 */
export class VariantManager {
  private variants: Map<string, Variant[]> = new Map();

  /**
   * Define variants for an experiment.
   * @param experimentId - The experiment ID
   * @param variants - Variant definitions (weights must sum to 1)
   * @returns Created variants with generated IDs
   */
  define(experimentId: string, variants: Omit<Variant, 'id'>[]): Variant[] {
    this.validateWeights(variants.map((v) => v.weight));
    const created = variants.map((v) => ({ ...v, id: uuid() }));
    this.variants.set(experimentId, created);
    return created;
  }

  /**
   * Reweight variants for a running experiment.
   * @param experimentId - The experiment ID
   * @param weights - Map of variant ID to new weight
   */
  reweight(experimentId: string, weights: Record<string, number>): Variant[] {
    const existing = this.variants.get(experimentId);
    if (!existing) throw new Error(`No variants for experiment: ${experimentId}`);

    const updated = existing.map((v) => ({
      ...v,
      weight: weights[v.id] ?? v.weight,
    }));
    this.validateWeights(updated.map((v) => v.weight));
    this.variants.set(experimentId, updated);
    return updated;
  }

  /**
   * Get variants for an experiment.
   * @param experimentId - The experiment ID
   */
  get(experimentId: string): Variant[] {
    return this.variants.get(experimentId) ?? [];
  }

  /**
   * Validate that weights sum to 1.0.
   * @param weights - Array of weights
   */
  private validateWeights(weights: number[]): void {
    const sum = weights.reduce((s, w) => s + w, 0);
    if (Math.abs(sum - 1.0) > 0.001) {
      throw new Error(`Weights must sum to 1.0 (got ${sum})`);
    }
  }
}
