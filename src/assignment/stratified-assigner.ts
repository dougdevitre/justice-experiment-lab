/**
 * @module StratifiedAssigner
 * @description Balanced assignment across demographic strata to ensure
 * fair representation in each variant group.
 */

import type { Variant } from '../types';

/**
 * StratifiedAssigner ensures balanced variant assignment across demographic groups.
 */
export class StratifiedAssigner {
  private strataCounts: Map<string, Record<string, number>> = new Map();

  /**
   * Assign a variant while maintaining balance within a stratum.
   * @param variants - Available variants
   * @param stratumKey - The stratum this user belongs to
   * @returns The selected variant
   */
  assign(variants: Variant[], stratumKey: string): Variant {
    if (!this.strataCounts.has(stratumKey)) {
      const counts: Record<string, number> = {};
      for (const v of variants) counts[v.id] = 0;
      this.strataCounts.set(stratumKey, counts);
    }

    const counts = this.strataCounts.get(stratumKey)!;
    let bestVariant = variants[0];
    let bestRatio = Infinity;

    for (const variant of variants) {
      const ratio = (counts[variant.id] ?? 0) / variant.weight;
      if (ratio < bestRatio) {
        bestRatio = ratio;
        bestVariant = variant;
      }
    }

    counts[bestVariant.id] = (counts[bestVariant.id] ?? 0) + 1;
    return bestVariant;
  }

  /**
   * Get current counts for a stratum.
   * @param stratumKey - The stratum key
   */
  getCounts(stratumKey: string): Record<string, number> {
    return this.strataCounts.get(stratumKey) ?? {};
  }

  /** Reset all strata counts. */
  reset(): void {
    this.strataCounts.clear();
  }
}
