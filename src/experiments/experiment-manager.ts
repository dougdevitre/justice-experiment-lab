/**
 * @module ExperimentManager
 * @description Manages the full lifecycle of experiments — create, start, stop, pause, and archive.
 * Validates experiment configurations and enforces state transitions.
 */

import { v4 as uuid } from 'uuid';
import type {
  Experiment,
  ExperimentStatus,
  CreateExperimentInput,
} from '../types';

/** Valid state transitions for the experiment lifecycle */
const VALID_TRANSITIONS: Record<ExperimentStatus, ExperimentStatus[]> = {
  draft: ['review'],
  review: ['active', 'draft'],
  active: ['paused', 'completed', 'stopped'],
  paused: ['active', 'stopped'],
  completed: ['archived'],
  stopped: ['archived'],
  archived: [],
};

/**
 * ExperimentManager handles CRUD operations and lifecycle management for experiments.
 *
 * @example
 * ```typescript
 * const manager = new ExperimentManager();
 * const experiment = await manager.create({
 *   name: 'simplified-form',
 *   hypothesis: 'Fewer fields increase completion',
 *   variants: [
 *     { name: 'control', weight: 0.5 },
 *     { name: 'simplified', weight: 0.5 }
 *   ],
 *   metrics: [{ name: 'completion_rate', type: 'conversion', primary: true }],
 *   sampleSize: 500
 * });
 * await manager.start(experiment.id);
 * ```
 */
export class ExperimentManager {
  private experiments: Map<string, Experiment> = new Map();

  /**
   * Create a new experiment in draft status.
   * @param input - Experiment definition
   * @returns The created experiment with generated IDs
   * @throws Error if variant weights don't sum to 1 or no primary metric is defined
   */
  async create(input: CreateExperimentInput): Promise<Experiment> {
    this.validateInput(input);

    const experiment: Experiment = {
      id: uuid(),
      name: input.name,
      hypothesis: input.hypothesis,
      status: 'draft',
      variants: input.variants.map((v) => ({ ...v, id: uuid() })),
      metrics: input.metrics,
      sampleSize: input.sampleSize,
      significanceLevel: input.significanceLevel ?? 0.05,
      power: input.power ?? 0.8,
      createdAt: new Date().toISOString(),
      tags: input.tags,
      ownerId: input.ownerId,
    };

    this.experiments.set(experiment.id, experiment);
    return experiment;
  }

  /**
   * Retrieve an experiment by ID.
   * @param id - Experiment identifier
   * @returns The experiment or undefined if not found
   */
  async get(id: string): Promise<Experiment | undefined> {
    return this.experiments.get(id);
  }

  /**
   * List all experiments, optionally filtered by status.
   * @param status - Optional status filter
   * @returns Array of matching experiments
   */
  async list(status?: ExperimentStatus): Promise<Experiment[]> {
    const all = Array.from(this.experiments.values());
    if (!status) return all;
    return all.filter((e) => e.status === status);
  }

  /**
   * Transition an experiment to a new state.
   * Enforces valid lifecycle transitions.
   * @param id - Experiment identifier
   * @param newStatus - Target status
   * @throws Error if the transition is invalid or experiment not found
   */
  async transition(id: string, newStatus: ExperimentStatus): Promise<Experiment> {
    const experiment = this.experiments.get(id);
    if (!experiment) {
      throw new Error(`Experiment not found: ${id}`);
    }

    const allowed = VALID_TRANSITIONS[experiment.status];
    if (!allowed.includes(newStatus)) {
      throw new Error(
        `Invalid transition from '${experiment.status}' to '${newStatus}'. ` +
        `Allowed: ${allowed.join(', ') || 'none'}`
      );
    }

    experiment.status = newStatus;

    if (newStatus === 'active' && !experiment.startedAt) {
      experiment.startedAt = new Date().toISOString();
    }
    if (newStatus === 'completed' || newStatus === 'stopped') {
      experiment.endedAt = new Date().toISOString();
    }

    this.experiments.set(id, experiment);
    return experiment;
  }

  /**
   * Start an experiment (moves draft -> review -> active).
   * @param id - Experiment identifier
   */
  async start(id: string): Promise<Experiment> {
    const experiment = this.experiments.get(id);
    if (!experiment) throw new Error(`Experiment not found: ${id}`);

    if (experiment.status === 'draft') {
      await this.transition(id, 'review');
    }
    return this.transition(id, 'active');
  }

  /**
   * Stop a running experiment early.
   * @param id - Experiment identifier
   */
  async stop(id: string): Promise<Experiment> {
    return this.transition(id, 'stopped');
  }

  /**
   * Pause a running experiment (can be resumed).
   * @param id - Experiment identifier
   */
  async pause(id: string): Promise<Experiment> {
    return this.transition(id, 'paused');
  }

  /**
   * Resume a paused experiment.
   * @param id - Experiment identifier
   */
  async resume(id: string): Promise<Experiment> {
    return this.transition(id, 'active');
  }

  /**
   * Archive a completed or stopped experiment.
   * @param id - Experiment identifier
   */
  async archive(id: string): Promise<Experiment> {
    return this.transition(id, 'archived');
  }

  /**
   * Validate experiment creation input.
   * @param input - The creation input to validate
   * @throws Error with descriptive message if validation fails
   */
  private validateInput(input: CreateExperimentInput): void {
    if (!input.name?.trim()) {
      throw new Error('Experiment name is required');
    }

    if (!input.hypothesis?.trim()) {
      throw new Error('Hypothesis is required');
    }

    if (!input.variants || input.variants.length < 2) {
      throw new Error('At least 2 variants are required (including control)');
    }

    const weightSum = input.variants.reduce((sum, v) => sum + v.weight, 0);
    if (Math.abs(weightSum - 1.0) > 0.001) {
      throw new Error(`Variant weights must sum to 1.0 (got ${weightSum})`);
    }

    if (!input.metrics || input.metrics.length === 0) {
      throw new Error('At least one metric is required');
    }

    const hasPrimary = input.metrics.some((m) => m.primary);
    if (!hasPrimary) {
      throw new Error('At least one primary metric is required');
    }

    if (input.sampleSize < 10) {
      throw new Error('Sample size must be at least 10');
    }
  }
}
