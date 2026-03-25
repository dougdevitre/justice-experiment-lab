/**
 * @module ExperimentReport
 * @description Generates human-readable experiment reports with results,
 * charts data, and actionable recommendations.
 */

import type { AnalysisResult, Experiment, FairnessReport } from '../types';

/** A generated report */
export interface Report {
  experimentId: string;
  experimentName: string;
  hypothesis: string;
  status: string;
  summary: string;
  metricSummaries: MetricSummary[];
  fairnessSummary?: string;
  recommendation: string;
  generatedAt: string;
}

/** Summary of a single metric result */
export interface MetricSummary {
  name: string;
  controlMean: number;
  treatmentMean: number;
  change: string;
  significant: boolean;
  pValue: string;
  effectSize: string;
}

/**
 * ExperimentReport generates structured reports from analysis results.
 */
export class ExperimentReport {
  /**
   * Generate a full report for an experiment.
   * @param experiment - The experiment definition
   * @param analysis - The analysis results
   * @returns A structured report
   */
  generate(experiment: Experiment, analysis: AnalysisResult): Report {
    const metricSummaries: MetricSummary[] = analysis.metricResults.map((r) => ({
      name: r.metricName,
      controlMean: r.controlMean,
      treatmentMean: r.treatmentMean,
      change: `${(r.relativeDifference * 100).toFixed(1)}%`,
      significant: r.significant,
      pValue: r.pValue.toFixed(4),
      effectSize: r.effectSize.toFixed(3),
    }));

    const recommendation = this.formatRecommendation(analysis.recommendation);
    const fairnessSummary = analysis.fairnessReport
      ? this.formatFairness(analysis.fairnessReport)
      : undefined;

    return {
      experimentId: experiment.id,
      experimentName: experiment.name,
      hypothesis: experiment.hypothesis,
      status: experiment.status,
      summary: this.formatSummary(experiment, analysis),
      metricSummaries,
      fairnessSummary,
      recommendation,
      generatedAt: new Date().toISOString(),
    };
  }

  private formatSummary(experiment: Experiment, analysis: AnalysisResult): string {
    const sig = analysis.overallSignificant ? 'statistically significant' : 'not statistically significant';
    return `Experiment '${experiment.name}' results are ${sig} (p=${analysis.pValue.toFixed(4)}).`;
  }

  private formatRecommendation(rec: string): string {
    const map: Record<string, string> = {
      ship: 'Results are positive and significant. Recommend shipping the treatment.',
      iterate: 'Results are mixed. Consider iterating on the treatment design.',
      stop: 'Treatment performs worse than control. Recommend stopping.',
      inconclusive: 'Results are not yet conclusive. Consider extending the experiment.',
    };
    return map[rec] ?? rec;
  }

  private formatFairness(report: FairnessReport): string {
    if (!report.hasDisparateImpact) {
      return 'No disparate impact detected across protected groups.';
    }
    const flagged = report.attributeResults
      .filter((r) => !r.passesFourFifthsRule)
      .map((r) => r.attribute);
    return `Disparate impact detected for: ${flagged.join(', ')}. Review required.`;
  }
}
