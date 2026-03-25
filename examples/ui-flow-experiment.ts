/**
 * @example UI Flow Experiment
 * @description Tests whether a simplified court filing form improves
 * completion rates compared to the current multi-step form.
 */

import {
  ExperimentManager,
  AssignmentEngine,
  EventCollector,
  OutcomeTracker,
} from '../src';

async function runUIFlowExperiment() {
  // --- 1. Create the experiment ---
  const manager = new ExperimentManager();
  const experiment = await manager.create({
    name: 'simplified-filing-form',
    hypothesis:
      'Reducing the filing form from 12 fields to 6 will increase completion rate by at least 15%',
    variants: [
      { name: 'Control — 12-field form', weight: 0.5 },
      { name: 'Treatment — 6-field form', weight: 0.5 },
    ],
    metrics: [
      { name: 'completion_rate', type: 'conversion', primary: true },
      { name: 'time_to_complete', type: 'duration', primary: false },
      { name: 'error_count', type: 'count', primary: false },
    ],
    sampleSize: 500,
  });

  console.log(`Created experiment: ${experiment.name} (${experiment.id})`);

  // --- 2. Start the experiment ---
  await manager.start(experiment.id);
  console.log(`Experiment status: ${experiment.status}`);

  // --- 3. Assign users as they arrive ---
  const engine = new AssignmentEngine({ strategy: 'random' });
  const collector = new EventCollector();
  const outcomes = new OutcomeTracker();

  // Simulate 10 users
  for (let i = 0; i < 10; i++) {
    const userId = `user_${i}`;
    const assignment = engine.assign(experiment, userId);

    console.log(`${userId} → variant: ${assignment.variantId}`);

    // Track events
    collector.track(experiment.id, assignment.variantId, userId, 'form_started');

    // Simulate some completions (treatment has higher rate)
    const isControl = assignment.variantId === experiment.variants[0].id;
    const completes = Math.random() < (isControl ? 0.4 : 0.7);

    if (completes) {
      collector.track(experiment.id, assignment.variantId, userId, 'form_completed');
      outcomes.record(experiment.id, assignment.variantId, userId, 'filing_submitted', {
        fieldsCompleted: isControl ? 12 : 6,
        timeSeconds: isControl ? 480 : 240,
      });
    }
  }

  // --- 4. Review collected data ---
  const events = collector.query(experiment.id);
  console.log(`\nCollected ${events.length} events`);

  const completions = collector.query(experiment.id, 'form_completed');
  console.log(`Completions: ${completions.length}`);
}

runUIFlowExperiment().catch(console.error);
