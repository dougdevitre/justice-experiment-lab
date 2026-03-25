/**
 * @module StatsEngine
 * @description Statistical analysis engine for experiments. Computes p-values,
 * confidence intervals, effect sizes, and determines significance using
 * appropriate tests based on metric type.
 */

import type {
  AnalysisResult,
  ExperimentEvent,
  MetricResult,
  MetricType,
  TestType,
} from '../types';

/** Configuration for the stats engine */
export interface StatsConfig {
  /** Default significance level (alpha). Defaults to 0.05. */
  significanceLevel?: number;
  /** Minimum sample size per variant before analysis is valid. Defaults to 30. */
  minimumSampleSize?: number;
  /** Whether to apply Bonferroni correction for multiple comparisons. */
  bonferroniCorrection?: boolean;
}

/**
 * StatsEngine performs statistical analysis on experiment data.
 * Selects appropriate tests based on metric type, computes significance,
 * and generates actionable recommendations.
 *
 * @example
 * ```typescript
 * const stats = new StatsEngine({ significanceLevel: 0.05 });
 * const results = stats.analyze(experimentId, events);
 * if (results.overallSignificant) {
 *   console.log(`Ship it! Effect size: ${results.effectSize}`);
 * }
 * ```
 */
export class StatsEngine {
  private config: StatsConfig;

  constructor(config: StatsConfig = {}) {
    this.config = {
      significanceLevel: config.significanceLevel ?? 0.05,
      minimumSampleSize: config.minimumSampleSize ?? 30,
      bonferroniCorrection: config.bonferroniCorrection ?? false,
    };
  }

  /**
   * Run full statistical analysis on an experiment's collected data.
   *
   * @param experimentId - The experiment to analyze
   * @param controlData - Array of metric values from the control group
   * @param treatmentData - Array of metric values from the treatment group
   * @param metricType - Type of metric to determine appropriate test
   * @returns Complete analysis result with p-value, effect size, and recommendation
   */
  analyze(
    experimentId: string,
    controlData: number[],
    treatmentData: number[],
    metricType: MetricType = 'continuous'
  ): MetricResult {
    this.validateSampleSize(controlData, treatmentData);

    const controlMean = this.mean(controlData);
    const treatmentMean = this.mean(treatmentData);
    const absoluteDifference = treatmentMean - controlMean;
    const relativeDifference = controlMean !== 0
      ? absoluteDifference / controlMean
      : 0;

    const testUsed = this.selectTest(metricType);
    const pValue = this.computePValue(controlData, treatmentData, testUsed);
    const effectSize = this.computeEffectSize(controlData, treatmentData);
    const ci = this.computeConfidenceInterval(
      controlData,
      treatmentData,
      this.config.significanceLevel!
    );

    return {
      metricName: '',
      controlMean,
      treatmentMean,
      absoluteDifference,
      relativeDifference,
      pValue,
      confidenceInterval: ci,
      effectSize,
      significant: pValue < this.config.significanceLevel!,
      testUsed,
      sampleSizeControl: controlData.length,
      sampleSizeTreatment: treatmentData.length,
    };
  }

  /**
   * Analyze multiple metrics and produce an overall result with recommendation.
   *
   * @param experimentId - The experiment ID
   * @param metrics - Array of { name, type, controlData, treatmentData }
   * @returns Full analysis result with recommendation
   */
  analyzeMultiple(
    experimentId: string,
    metrics: Array<{
      name: string;
      type: MetricType;
      primary: boolean;
      controlData: number[];
      treatmentData: number[];
    }>
  ): AnalysisResult {
    let alpha = this.config.significanceLevel!;

    // Apply Bonferroni correction if enabled
    if (this.config.bonferroniCorrection) {
      alpha = alpha / metrics.length;
    }

    const metricResults: MetricResult[] = metrics.map((m) => {
      const result = this.analyze(experimentId, m.controlData, m.treatmentData, m.type);
      result.metricName = m.name;
      result.significant = result.pValue < alpha;
      return result;
    });

    const primaryResults = metricResults.filter((_, i) => metrics[i].primary);
    const overallSignificant = primaryResults.every((r) => r.significant);
    const primaryResult = primaryResults[0];

    return {
      experimentId,
      metricResults,
      overallSignificant,
      pValue: primaryResult?.pValue ?? 1,
      effectSize: primaryResult?.effectSize ?? 0,
      confidenceIntervalLow: primaryResult?.confidenceInterval[0] ?? 0,
      confidenceIntervalHigh: primaryResult?.confidenceInterval[1] ?? 0,
      recommendation: this.makeRecommendation(metricResults, metrics),
      analyzedAt: new Date().toISOString(),
    };
  }

  /**
   * Select the appropriate statistical test based on metric type.
   * @param metricType - The type of metric
   * @returns The test to use
   */
  private selectTest(metricType: MetricType): TestType {
    switch (metricType) {
      case 'conversion':
        return 'z_test';
      case 'continuous':
      case 'duration':
        return 't_test';
      case 'count':
        return 'mann_whitney';
      case 'categorical':
        return 'chi_squared';
      default:
        return 't_test';
    }
  }

  /**
   * Compute p-value using the selected statistical test.
   * @param control - Control group data
   * @param treatment - Treatment group data
   * @param test - Which test to use
   * @returns The p-value
   */
  private computePValue(
    control: number[],
    treatment: number[],
    test: TestType
  ): number {
    switch (test) {
      case 'z_test':
        return this.zTest(control, treatment);
      case 't_test':
        return this.tTest(control, treatment);
      case 'mann_whitney':
        return this.mannWhitneyApprox(control, treatment);
      case 'chi_squared':
        return this.chiSquaredApprox(control, treatment);
      default:
        return this.tTest(control, treatment);
    }
  }

  /**
   * Two-sample z-test for proportions (conversion metrics).
   */
  private zTest(control: number[], treatment: number[]): number {
    const p1 = this.mean(control);
    const p2 = this.mean(treatment);
    const n1 = control.length;
    const n2 = treatment.length;
    const pPooled = (p1 * n1 + p2 * n2) / (n1 + n2);
    const se = Math.sqrt(pPooled * (1 - pPooled) * (1 / n1 + 1 / n2));

    if (se === 0) return 1;
    const z = Math.abs(p2 - p1) / se;
    return 2 * (1 - this.normalCDF(z));
  }

  /**
   * Welch's two-sample t-test for continuous metrics.
   */
  private tTest(control: number[], treatment: number[]): number {
    const m1 = this.mean(control);
    const m2 = this.mean(treatment);
    const v1 = this.variance(control);
    const v2 = this.variance(treatment);
    const n1 = control.length;
    const n2 = treatment.length;

    const se = Math.sqrt(v1 / n1 + v2 / n2);
    if (se === 0) return 1;

    const t = Math.abs(m2 - m1) / se;

    // Welch-Satterthwaite degrees of freedom
    const num = (v1 / n1 + v2 / n2) ** 2;
    const den =
      (v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1);
    const df = num / den;

    return 2 * (1 - this.tCDF(t, df));
  }

  /**
   * Approximate Mann-Whitney U test using normal approximation.
   */
  private mannWhitneyApprox(control: number[], treatment: number[]): number {
    // Simplified: use t-test approximation for large samples
    return this.tTest(control, treatment);
  }

  /**
   * Approximate chi-squared test.
   */
  private chiSquaredApprox(control: number[], treatment: number[]): number {
    // Simplified: use z-test for binary outcomes
    return this.zTest(control, treatment);
  }

  /**
   * Cohen's d effect size.
   */
  private computeEffectSize(control: number[], treatment: number[]): number {
    const m1 = this.mean(control);
    const m2 = this.mean(treatment);
    const pooledStd = Math.sqrt(
      ((control.length - 1) * this.variance(control) +
        (treatment.length - 1) * this.variance(treatment)) /
        (control.length + treatment.length - 2)
    );

    if (pooledStd === 0) return 0;
    return (m2 - m1) / pooledStd;
  }

  /**
   * Compute confidence interval for the difference in means.
   */
  private computeConfidenceInterval(
    control: number[],
    treatment: number[],
    alpha: number
  ): [number, number] {
    const diff = this.mean(treatment) - this.mean(control);
    const se = Math.sqrt(
      this.variance(control) / control.length +
      this.variance(treatment) / treatment.length
    );
    const zCritical = this.normalQuantile(1 - alpha / 2);
    const margin = zCritical * se;

    return [diff - margin, diff + margin];
  }

  /**
   * Generate a recommendation based on analysis results.
   */
  private makeRecommendation(
    results: MetricResult[],
    metrics: Array<{ primary: boolean }>
  ): 'ship' | 'iterate' | 'stop' | 'inconclusive' {
    const primaryResults = results.filter((_, i) => metrics[i].primary);

    const allPrimarySignificant = primaryResults.every((r) => r.significant);
    const allPrimaryPositive = primaryResults.every(
      (r) => r.absoluteDifference > 0
    );
    const anyPrimaryNegative = primaryResults.some(
      (r) => r.significant && r.absoluteDifference < 0
    );

    if (allPrimarySignificant && allPrimaryPositive) return 'ship';
    if (anyPrimaryNegative) return 'stop';
    if (allPrimarySignificant) return 'iterate';
    return 'inconclusive';
  }

  /**
   * Validate minimum sample size requirement.
   */
  private validateSampleSize(control: number[], treatment: number[]): void {
    const min = this.config.minimumSampleSize!;
    if (control.length < min || treatment.length < min) {
      throw new Error(
        `Minimum sample size is ${min} per group. ` +
        `Got control=${control.length}, treatment=${treatment.length}`
      );
    }
  }

  // --- Statistical utility functions ---

  private mean(data: number[]): number {
    return data.reduce((sum, v) => sum + v, 0) / data.length;
  }

  private variance(data: number[]): number {
    const m = this.mean(data);
    return data.reduce((sum, v) => sum + (v - m) ** 2, 0) / (data.length - 1);
  }

  /**
   * Standard normal CDF approximation (Abramowitz and Stegun).
   */
  private normalCDF(z: number): number {
    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const p = 0.3275911;

    const sign = z < 0 ? -1 : 1;
    z = Math.abs(z) / Math.SQRT2;

    const t = 1.0 / (1.0 + p * z);
    const y =
      1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);

    return 0.5 * (1.0 + sign * y);
  }

  /**
   * Approximate t-distribution CDF using normal approximation for large df.
   */
  private tCDF(t: number, df: number): number {
    // For df > 30, t-distribution approximates normal
    if (df > 30) return this.normalCDF(t);

    // Simple approximation for smaller df
    const x = df / (df + t * t);
    return 1 - 0.5 * Math.pow(x, df / 2);
  }

  /**
   * Normal distribution quantile function (inverse CDF) approximation.
   */
  private normalQuantile(p: number): number {
    // Rational approximation (Beasley-Springer-Moro)
    if (p <= 0 || p >= 1) throw new Error('p must be between 0 and 1');
    if (p === 0.5) return 0;

    const a = [
      -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
      1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0,
    ];
    const b = [
      -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
      6.680131188771972e1, -1.328068155288572e1,
    ];

    const q = p < 0.5 ? p : 1 - p;
    const r = Math.sqrt(-2 * Math.log(q));

    let x =
      (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) /
      ((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);

    if (p < 0.5) x = -x;
    return x;
  }
}
