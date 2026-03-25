/**
 * @module RandomAssigner
 * @description Pure random assignment strategy using weighted variant selection.
 */

import type { Variant } from '../types';

/**
 * RandomAssigner selects variants using weighted random selection.
 */
export class RandomAssigner {
  /**
   * Select a variant at random based on weights.
   * @param variants - Available variants with weights
   * @param seed - Optional random seed for reproducibility
   * @returns The selected variant
   */
  assign(variants: Variant[], seed?: number): Variant {
    const roll = seed !== undefined ? this.seededRandom(seed) : Math.random();
    let cumulative = 0;

    for (const variant of variants) {
      cumulative += variant.weight;
      if (roll <= cumulative) return variant;
    }

    return variants[variants.length - 1];
  }

  /**
   * Simple seeded random for reproducibility in tests.
   */
  private seededRandom(seed: number): number {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  }
}
