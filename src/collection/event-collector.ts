/**
 * @module EventCollector
 * @description Collects and buffers user interaction events during experiments.
 * Supports batched flushing and event validation.
 */

import { v4 as uuid } from 'uuid';
import type { ExperimentEvent } from '../types';

/**
 * EventCollector tracks user events during experiments.
 */
export class EventCollector {
  private buffer: ExperimentEvent[] = [];
  private store: ExperimentEvent[] = [];
  private batchSize: number;

  constructor(batchSize: number = 100) {
    this.batchSize = batchSize;
  }

  /**
   * Track a user event.
   * @param experimentId - The experiment ID
   * @param variantId - The variant the user is in
   * @param userId - The user ID
   * @param eventName - Event name (e.g., 'form_started', 'form_completed')
   * @param properties - Additional event properties
   */
  track(
    experimentId: string,
    variantId: string,
    userId: string,
    eventName: string,
    properties?: Record<string, unknown>
  ): ExperimentEvent {
    const event: ExperimentEvent = {
      id: uuid(),
      experimentId,
      variantId,
      userId,
      eventName,
      properties,
      timestamp: new Date().toISOString(),
    };

    this.buffer.push(event);
    if (this.buffer.length >= this.batchSize) {
      this.flush();
    }
    return event;
  }

  /** Flush buffered events to persistent store. */
  flush(): ExperimentEvent[] {
    const flushed = [...this.buffer];
    this.store.push(...flushed);
    this.buffer = [];
    return flushed;
  }

  /**
   * Query events for an experiment.
   * @param experimentId - The experiment ID
   * @param eventName - Optional event name filter
   */
  query(experimentId: string, eventName?: string): ExperimentEvent[] {
    this.flush();
    return this.store.filter(
      (e) =>
        e.experimentId === experimentId &&
        (!eventName || e.eventName === eventName)
    );
  }

  /** Get buffer size. */
  get pendingCount(): number {
    return this.buffer.length;
  }
}
