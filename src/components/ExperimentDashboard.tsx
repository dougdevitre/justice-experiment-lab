/**
 * @module ExperimentDashboard
 * @description Overview dashboard showing all experiments with status, progress, and key metrics.
 */

import React from 'react';
import type { Experiment, AnalysisResult } from '../types';

export interface ExperimentDashboardProps {
  /** List of experiments to display */
  experiments: Experiment[];
  /** Analysis results keyed by experiment ID */
  results?: Record<string, AnalysisResult>;
  /** Callback when an experiment is selected */
  onSelect?: (experimentId: string) => void;
  /** Callback to create a new experiment */
  onCreate?: () => void;
}

/**
 * ExperimentDashboard provides a high-level overview of all experiments.
 */
export const ExperimentDashboard: React.FC<ExperimentDashboardProps> = ({
  experiments,
  results,
  onSelect,
  onCreate,
}) => {
  return (
    <div className="experiment-dashboard">
      <header className="dashboard-header">
        <h1>Experiment Lab</h1>
        <button onClick={onCreate} className="btn-primary">
          New Experiment
        </button>
      </header>
      <div className="experiment-list">
        {experiments.map((exp) => (
          <div
            key={exp.id}
            className={`experiment-card status-${exp.status}`}
            onClick={() => onSelect?.(exp.id)}
            role="button"
            tabIndex={0}
          >
            <h3>{exp.name}</h3>
            <p className="hypothesis">{exp.hypothesis}</p>
            <div className="meta">
              <span className={`status-badge ${exp.status}`}>{exp.status}</span>
              <span className="variants">{exp.variants.length} variants</span>
              {results?.[exp.id] && (
                <span className="significance">
                  p={results[exp.id].pValue.toFixed(3)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
