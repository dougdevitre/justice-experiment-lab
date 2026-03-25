/**
 * @jest-environment node
 */

import { StatsEngine } from '../src/analysis/stats-engine';

describe('StatsEngine', () => {
  let stats: StatsEngine;

  beforeEach(() => {
    stats = new StatsEngine({ significanceLevel: 0.05, minimumSampleSize: 30 });
  });

  describe('analyze()', () => {
    it('should detect significant difference in conversion rates', () => {
      // Control: 30% conversion, Treatment: 50% conversion
      const control = Array.from({ length: 200 }, () => (Math.random() < 0.3 ? 1 : 0));
      const treatment = Array.from({ length: 200 }, () => (Math.random() < 0.5 ? 1 : 0));

      const result = stats.analyze('exp_1', control, treatment, 'conversion');
      expect(result.pValue).toBeLessThan(0.05);
      expect(result.significant).toBe(true);
      expect(result.absoluteDifference).toBeGreaterThan(0);
    });

    it('should not flag identical groups as significant', () => {
      const data = Array.from({ length: 100 }, () => (Math.random() < 0.5 ? 1 : 0));
      const control = data.slice(0, 50);
      const treatment = data.slice(0, 50);

      // Same data should not be significant
      const result = stats.analyze('exp_2', control, treatment, 'conversion');
      // p-value should be 1 (identical data)
      expect(result.pValue).toBeGreaterThanOrEqual(0.05);
    });

    it('should throw if sample size is below minimum', () => {
      const small = [1, 0, 1, 0, 1];
      expect(() => stats.analyze('exp_3', small, small, 'conversion')).toThrow(
        'Minimum sample size'
      );
    });

    it('should compute Cohen\'s d effect size', () => {
      const control = Array.from({ length: 100 }, () => Math.random() * 10);
      const treatment = Array.from({ length: 100 }, () => Math.random() * 10 + 5);

      const result = stats.analyze('exp_4', control, treatment, 'continuous');
      // Adding 5 to treatment should give a large effect size
      expect(Math.abs(result.effectSize)).toBeGreaterThan(1.0);
    });

    it('should compute confidence intervals', () => {
      const control = Array.from({ length: 100 }, () => Math.random() * 10);
      const treatment = Array.from({ length: 100 }, () => Math.random() * 10 + 2);

      const result = stats.analyze('exp_5', control, treatment, 'continuous');
      const [lo, hi] = result.confidenceInterval;
      expect(lo).toBeLessThan(hi);
      // The true difference is ~2, CI should contain it
      expect(lo).toBeLessThan(3);
      expect(hi).toBeGreaterThan(0);
    });
  });

  describe('analyzeMultiple()', () => {
    it('should recommend ship when primary metrics are significant and positive', () => {
      const result = stats.analyzeMultiple('exp_multi', [
        {
          name: 'completion_rate',
          type: 'conversion',
          primary: true,
          controlData: Array.from({ length: 200 }, () => (Math.random() < 0.3 ? 1 : 0)),
          treatmentData: Array.from({ length: 200 }, () => (Math.random() < 0.6 ? 1 : 0)),
        },
        {
          name: 'satisfaction',
          type: 'continuous',
          primary: false,
          controlData: Array.from({ length: 200 }, () => Math.random() * 5),
          treatmentData: Array.from({ length: 200 }, () => Math.random() * 5 + 1),
        },
      ]);

      expect(result.overallSignificant).toBe(true);
      expect(result.recommendation).toBe('ship');
      expect(result.metricResults).toHaveLength(2);
    });

    it('should recommend stop when treatment is significantly worse', () => {
      const result = stats.analyzeMultiple('exp_bad', [
        {
          name: 'completion_rate',
          type: 'conversion',
          primary: true,
          controlData: Array.from({ length: 200 }, () => (Math.random() < 0.6 ? 1 : 0)),
          treatmentData: Array.from({ length: 200 }, () => (Math.random() < 0.2 ? 1 : 0)),
        },
      ]);

      expect(result.recommendation).toBe('stop');
    });
  });
});
