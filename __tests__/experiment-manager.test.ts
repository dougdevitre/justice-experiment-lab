/**
 * @jest-environment node
 */

import { ExperimentManager } from '../src/experiments/experiment-manager';
import type { CreateExperimentInput } from '../src/types';

describe('ExperimentManager', () => {
  let manager: ExperimentManager;

  const validInput: CreateExperimentInput = {
    name: 'test-experiment',
    hypothesis: 'Treatment improves completion rate',
    variants: [
      { name: 'Control', weight: 0.5 },
      { name: 'Treatment', weight: 0.5 },
    ],
    metrics: [
      { name: 'completion_rate', type: 'conversion', primary: true },
    ],
    sampleSize: 100,
  };

  beforeEach(() => {
    manager = new ExperimentManager();
  });

  describe('create()', () => {
    it('should create an experiment in draft status', async () => {
      const experiment = await manager.create(validInput);
      expect(experiment.id).toBeDefined();
      expect(experiment.name).toBe('test-experiment');
      expect(experiment.status).toBe('draft');
      expect(experiment.variants).toHaveLength(2);
      expect(experiment.variants[0].id).toBeDefined();
    });

    it('should reject if variant weights do not sum to 1', async () => {
      const input = {
        ...validInput,
        variants: [
          { name: 'A', weight: 0.3 },
          { name: 'B', weight: 0.3 },
        ],
      };
      await expect(manager.create(input)).rejects.toThrow('weights must sum to 1.0');
    });

    it('should reject if no primary metric is defined', async () => {
      const input = {
        ...validInput,
        metrics: [{ name: 'clicks', type: 'count' as const, primary: false }],
      };
      await expect(manager.create(input)).rejects.toThrow('primary metric');
    });

    it('should reject fewer than 2 variants', async () => {
      const input = {
        ...validInput,
        variants: [{ name: 'Only one', weight: 1.0 }],
      };
      await expect(manager.create(input)).rejects.toThrow('At least 2 variants');
    });

    it('should set default significance level and power', async () => {
      const experiment = await manager.create(validInput);
      expect(experiment.significanceLevel).toBe(0.05);
      expect(experiment.power).toBe(0.8);
    });
  });

  describe('lifecycle transitions', () => {
    it('should transition draft -> review -> active', async () => {
      const exp = await manager.create(validInput);
      await manager.transition(exp.id, 'review');
      const active = await manager.transition(exp.id, 'active');
      expect(active.status).toBe('active');
      expect(active.startedAt).toBeDefined();
    });

    it('should reject invalid transitions', async () => {
      const exp = await manager.create(validInput);
      await expect(manager.transition(exp.id, 'completed')).rejects.toThrow(
        'Invalid transition'
      );
    });

    it('should set endedAt when stopping', async () => {
      const exp = await manager.create(validInput);
      await manager.start(exp.id);
      const stopped = await manager.stop(exp.id);
      expect(stopped.status).toBe('stopped');
      expect(stopped.endedAt).toBeDefined();
    });

    it('should allow pause and resume', async () => {
      const exp = await manager.create(validInput);
      await manager.start(exp.id);
      const paused = await manager.pause(exp.id);
      expect(paused.status).toBe('paused');
      const resumed = await manager.resume(exp.id);
      expect(resumed.status).toBe('active');
    });
  });

  describe('start()', () => {
    it('should shortcut from draft directly to active', async () => {
      const exp = await manager.create(validInput);
      const started = await manager.start(exp.id);
      expect(started.status).toBe('active');
    });

    it('should throw for non-existent experiment', async () => {
      await expect(manager.start('nonexistent')).rejects.toThrow('not found');
    });
  });

  describe('list()', () => {
    it('should list all experiments', async () => {
      await manager.create(validInput);
      await manager.create({ ...validInput, name: 'second' });
      const all = await manager.list();
      expect(all).toHaveLength(2);
    });

    it('should filter by status', async () => {
      const exp = await manager.create(validInput);
      await manager.start(exp.id);
      await manager.create({ ...validInput, name: 'draft-exp' });
      const drafts = await manager.list('draft');
      expect(drafts).toHaveLength(1);
      expect(drafts[0].name).toBe('draft-exp');
    });
  });
});
