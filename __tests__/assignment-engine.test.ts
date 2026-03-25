/**
 * @jest-environment node
 */

import { AssignmentEngine } from '../src/assignment/assignment-engine';
import type { Experiment } from '../src/types';

describe('AssignmentEngine', () => {
  const mockExperiment: Experiment = {
    id: 'exp_001',
    name: 'Test Experiment',
    hypothesis: 'Treatment improves outcome',
    status: 'active',
    variants: [
      { id: 'v_control', name: 'Control', weight: 0.5 },
      { id: 'v_treatment', name: 'Treatment', weight: 0.5 },
    ],
    metrics: [{ name: 'completion', type: 'conversion', primary: true }],
    sampleSize: 100,
    significanceLevel: 0.05,
    power: 0.8,
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
  };

  describe('random assignment', () => {
    it('should assign users to variants', () => {
      const engine = new AssignmentEngine({ strategy: 'random' });
      const assignment = engine.assign(mockExperiment, 'user_1');

      expect(assignment.experimentId).toBe('exp_001');
      expect(assignment.userId).toBe('user_1');
      expect(['v_control', 'v_treatment']).toContain(assignment.variantId);
    });

    it('should return the same assignment for the same user', () => {
      const engine = new AssignmentEngine({ strategy: 'random' });
      const first = engine.assign(mockExperiment, 'user_1');
      const second = engine.assign(mockExperiment, 'user_1');

      expect(first.variantId).toBe(second.variantId);
      expect(first.id).toBe(second.id);
    });

    it('should distribute roughly evenly over many assignments', () => {
      const engine = new AssignmentEngine({ strategy: 'random' });
      const counts: Record<string, number> = { v_control: 0, v_treatment: 0 };

      for (let i = 0; i < 1000; i++) {
        const a = engine.assign(mockExperiment, `user_${i}`);
        counts[a.variantId]++;
      }

      // With 50/50 weights, expect roughly equal split (within 10%)
      expect(counts.v_control).toBeGreaterThan(400);
      expect(counts.v_control).toBeLessThan(600);
    });
  });

  describe('stratified assignment', () => {
    it('should balance across demographic groups', () => {
      const engine = new AssignmentEngine({
        strategy: 'stratified',
        stratifyBy: ['language'],
      });

      const spanishCounts: Record<string, number> = { v_control: 0, v_treatment: 0 };
      for (let i = 0; i < 100; i++) {
        const a = engine.assign(mockExperiment, `es_user_${i}`, {
          demographics: { language: 'es' },
        });
        spanishCounts[a.variantId]++;
      }

      // Stratified should be very close to 50/50
      expect(spanishCounts.v_control).toBeGreaterThan(45);
      expect(spanishCounts.v_control).toBeLessThan(55);
    });
  });

  describe('deterministic assignment', () => {
    it('should give same variant for same user+experiment combo', () => {
      const engine = new AssignmentEngine({ strategy: 'deterministic' });
      // Create two separate engines to verify consistency
      const engine2 = new AssignmentEngine({ strategy: 'deterministic' });

      const a1 = engine.assign(mockExperiment, 'stable_user');
      const a2 = engine2.assign(mockExperiment, 'stable_user');

      expect(a1.variantId).toBe(a2.variantId);
    });
  });

  describe('error handling', () => {
    it('should throw if experiment is not active', () => {
      const engine = new AssignmentEngine({ strategy: 'random' });
      const draftExperiment = { ...mockExperiment, status: 'draft' as const };

      expect(() => engine.assign(draftExperiment, 'user_1')).toThrow(
        'status is \'draft\''
      );
    });
  });

  describe('getVariantCounts()', () => {
    it('should count assignments per variant', () => {
      const engine = new AssignmentEngine({ strategy: 'random' });
      for (let i = 0; i < 50; i++) {
        engine.assign(mockExperiment, `user_${i}`);
      }

      const counts = engine.getVariantCounts('exp_001');
      const total = Object.values(counts).reduce((s, c) => s + c, 0);
      expect(total).toBe(50);
    });
  });
});
