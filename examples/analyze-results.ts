/**
 * @example Analyze Experiment Results
 * @description Demonstrates running statistical analysis and fairness checks
 * on completed experiment data.
 */

import { StatsEngine, FairnessChecker } from '../src';
import type { Assignment } from '../src';

async function analyzeResults() {
  // --- 1. Set up analysis engine ---
  const stats = new StatsEngine({
    significanceLevel: 0.05,
    minimumSampleSize: 30,
    bonferroniCorrection: true,
  });

  // --- 2. Simulated data: completion rates ---
  // Control group: 40% completion rate
  const controlData = Array.from({ length: 200 }, () =>
    Math.random() < 0.4 ? 1 : 0
  );
  // Treatment group: 55% completion rate
  const treatmentData = Array.from({ length: 200 }, () =>
    Math.random() < 0.55 ? 1 : 0
  );

  // --- 3. Analyze multiple metrics ---
  const results = stats.analyzeMultiple('exp_001', [
    {
      name: 'completion_rate',
      type: 'conversion',
      primary: true,
      controlData,
      treatmentData,
    },
    {
      name: 'time_to_complete',
      type: 'continuous',
      primary: false,
      controlData: Array.from({ length: 200 }, () => 300 + Math.random() * 200),
      treatmentData: Array.from({ length: 200 }, () => 200 + Math.random() * 150),
    },
  ]);

  console.log('=== Analysis Results ===');
  console.log(`Overall significant: ${results.overallSignificant}`);
  console.log(`Recommendation: ${results.recommendation}`);

  for (const metric of results.metricResults) {
    console.log(`\n--- ${metric.metricName} ---`);
    console.log(`  Control mean: ${metric.controlMean.toFixed(3)}`);
    console.log(`  Treatment mean: ${metric.treatmentMean.toFixed(3)}`);
    console.log(`  p-value: ${metric.pValue.toFixed(4)}`);
    console.log(`  Effect size: ${metric.effectSize.toFixed(3)}`);
    console.log(`  CI: [${metric.confidenceInterval[0].toFixed(3)}, ${metric.confidenceInterval[1].toFixed(3)}]`);
    console.log(`  Significant: ${metric.significant}`);
  }

  // --- 4. Fairness check ---
  const checker = new FairnessChecker({
    protectedAttributes: ['race', 'language'],
    disparateImpactThreshold: 0.8,
    minimumGroupSize: 10,
  });

  // Build mock assignments with demographics
  const mockAssignments: Assignment[] = [];
  const outcomesByUser = new Map<string, number>();

  const races = ['white', 'black', 'hispanic', 'asian'];
  const languages = ['en', 'es'];

  for (let i = 0; i < 400; i++) {
    const userId = `user_${i}`;
    mockAssignments.push({
      id: `asgn_${i}`,
      experimentId: 'exp_001',
      variantId: i < 200 ? 'control' : 'treatment',
      userId,
      strategy: 'random',
      demographics: {
        race: races[i % races.length],
        language: languages[i % languages.length],
      },
      assignedAt: new Date().toISOString(),
    });
    // Give similar outcomes across demographics (fair experiment)
    outcomesByUser.set(userId, Math.random() < 0.5 ? 1 : 0);
  }

  const fairnessReport = checker.check(mockAssignments, outcomesByUser, 'completion_rate');

  console.log('\n=== Fairness Report ===');
  console.log(`Disparate impact: ${fairnessReport.hasDisparateImpact}`);
  console.log(`Overall score: ${fairnessReport.overallScore.toFixed(3)}`);
  for (const attr of fairnessReport.attributeResults) {
    console.log(`\n  ${attr.attribute}: ratio=${attr.disparateImpactRatio.toFixed(3)}, passes=${attr.passesFourFifthsRule}`);
    if (attr.recommendation) {
      console.log(`  Recommendation: ${attr.recommendation}`);
    }
  }
}

analyzeResults().catch(console.error);
