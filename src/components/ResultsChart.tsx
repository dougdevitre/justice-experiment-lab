/**
 * @module ResultsChart
 * @description Variant comparison charts showing metric values, confidence intervals,
 * and statistical significance for experiment results.
 */

import React from 'react';
import type { MetricResult } from '../types';

export interface ResultsChartProps {
  /** Metric results to visualize */
  results: MetricResult[];
  /** Chart title */
  title?: string;
}

/**
 * ResultsChart renders a comparison of metrics across experiment variants.
 */
export const ResultsChart: React.FC<ResultsChartProps> = ({ results, title }) => {
  return (
    <div className="results-chart">
      {title && <h3>{title}</h3>}
      <div className="metric-bars">
        {results.map((result) => (
          <div key={result.metricName} className="metric-row">
            <span className="metric-name">{result.metricName}</span>
            <div className="bars">
              <div className="bar control" style={{ width: `${result.controlMean * 100}%` }}>
                Control: {result.controlMean.toFixed(3)}
              </div>
              <div className="bar treatment" style={{ width: `${result.treatmentMean * 100}%` }}>
                Treatment: {result.treatmentMean.toFixed(3)}
              </div>
            </div>
            <span className={`significance ${result.significant ? 'sig' : 'not-sig'}`}>
              {result.significant ? 'Significant' : 'Not significant'}
              {' '}(p={result.pValue.toFixed(3)})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
