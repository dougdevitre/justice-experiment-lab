/**
 * @example Messaging A/B Test
 * @description Tests which notification message style (formal vs. plain language)
 * leads to higher court appearance rates.
 */

import {
  ExperimentManager,
  AssignmentEngine,
  FeatureFlagManager,
  EventCollector,
} from '../src';

async function runMessagingTest() {
  const manager = new ExperimentManager();

  // --- 1. Define a messaging experiment ---
  const experiment = await manager.create({
    name: 'hearing-reminder-messaging',
    hypothesis:
      'Plain language hearing reminders increase appearance rate compared to formal legal language',
    variants: [
      {
        name: 'Formal',
        weight: 0.5,
        config: { message_style: 'formal' },
      },
      {
        name: 'Plain Language',
        weight: 0.5,
        config: { message_style: 'plain' },
      },
    ],
    metrics: [
      { name: 'appearance_rate', type: 'conversion', primary: true },
      { name: 'reminder_open_rate', type: 'conversion', primary: false },
      { name: 'satisfaction_score', type: 'continuous', primary: false },
    ],
    sampleSize: 1000,
  });

  await manager.start(experiment.id);

  // --- 2. Set up feature flags ---
  const flags = new FeatureFlagManager();
  flags.setDefault('message_style', true, 'formal');

  // --- 3. Assign user and apply flags ---
  const engine = new AssignmentEngine({ strategy: 'stratified', stratifyBy: ['language'] });
  const collector = new EventCollector();

  const userId = 'litigant_42';
  const assignment = engine.assign(experiment, userId, {
    demographics: { language: 'es', caseType: 'eviction' },
  });

  // Apply variant-specific flags
  const assignedVariant = experiment.variants.find(
    (v) => v.id === assignment.variantId
  )!;
  flags.applyVariant(userId, assignedVariant);

  // --- 4. Use flag in application ---
  const messageStyle = flags.getFlag('message_style', userId);
  console.log(`User ${userId} message style: ${messageStyle?.value}`);

  // Track reminder sent
  collector.track(experiment.id, assignment.variantId, userId, 'reminder_sent', {
    style: messageStyle?.value,
    channel: 'sms',
  });

  // Track reminder opened
  collector.track(experiment.id, assignment.variantId, userId, 'reminder_opened');

  // Track court appearance
  collector.track(experiment.id, assignment.variantId, userId, 'court_appearance', {
    appeared: true,
    onTime: true,
  });

  console.log(`Events collected: ${collector.pendingCount}`);
  collector.flush();
}

runMessagingTest().catch(console.error);
