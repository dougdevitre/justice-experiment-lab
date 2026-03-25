/**
 * @module DesignWizard
 * @description Step-by-step experiment design wizard. Guides users through
 * hypothesis definition, variant creation, metric selection, and sample size calculation.
 */

import React, { useState } from 'react';
import type { CreateExperimentInput, ExperimentMetric, Variant } from '../types';

export interface DesignWizardProps {
  /** Callback when experiment design is complete */
  onComplete: (input: CreateExperimentInput) => void;
  /** Callback to cancel wizard */
  onCancel?: () => void;
}

type WizardStep = 'hypothesis' | 'variants' | 'metrics' | 'sample-size' | 'review';

/**
 * DesignWizard walks users through creating a well-designed experiment.
 */
export const DesignWizard: React.FC<DesignWizardProps> = ({ onComplete, onCancel }) => {
  const [step, setStep] = useState<WizardStep>('hypothesis');
  const [name, setName] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [variants, setVariants] = useState<Omit<Variant, 'id'>[]>([
    { name: 'Control', weight: 0.5 },
    { name: 'Treatment', weight: 0.5 },
  ]);
  const [metrics, setMetrics] = useState<ExperimentMetric[]>([]);
  const [sampleSize, setSampleSize] = useState(500);

  const steps: WizardStep[] = ['hypothesis', 'variants', 'metrics', 'sample-size', 'review'];
  const currentIndex = steps.indexOf(step);

  const next = () => setStep(steps[currentIndex + 1]);
  const back = () => setStep(steps[currentIndex - 1]);

  const submit = () => {
    onComplete({ name, hypothesis, variants, metrics, sampleSize });
  };

  return (
    <div className="design-wizard">
      <div className="step-indicator">
        {steps.map((s, i) => (
          <span key={s} className={`step ${i <= currentIndex ? 'active' : ''}`}>
            {s.replace('-', ' ')}
          </span>
        ))}
      </div>

      <div className="step-content">
        {step === 'hypothesis' && (
          <div>
            <h2>Define Your Hypothesis</h2>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Experiment name" />
            <textarea value={hypothesis} onChange={(e) => setHypothesis(e.target.value)} placeholder="If we change X, then Y will improve because Z" />
          </div>
        )}
        {step === 'review' && (
          <div>
            <h2>Review Experiment</h2>
            <p><strong>Name:</strong> {name}</p>
            <p><strong>Hypothesis:</strong> {hypothesis}</p>
            <p><strong>Variants:</strong> {variants.length}</p>
            <p><strong>Metrics:</strong> {metrics.length}</p>
            <p><strong>Sample Size:</strong> {sampleSize}</p>
          </div>
        )}
      </div>

      <div className="wizard-actions">
        {currentIndex > 0 && <button onClick={back}>Back</button>}
        {onCancel && <button onClick={onCancel}>Cancel</button>}
        {currentIndex < steps.length - 1 ? (
          <button onClick={next} className="btn-primary">Next</button>
        ) : (
          <button onClick={submit} className="btn-primary">Create Experiment</button>
        )}
      </div>
    </div>
  );
};
