/**
 * @module FeatureFlagManager
 * @description Manages feature flags driven by experiment assignments.
 * Toggles features on or off based on which variant a user is assigned to.
 */

import type { Assignment, Variant } from '../types';

/** A feature flag state */
export interface FeatureFlag {
  key: string;
  enabled: boolean;
  value?: unknown;
  source: 'experiment' | 'override' | 'default';
}

/**
 * FeatureFlagManager toggles features based on experiment variant assignments.
 */
export class FeatureFlagManager {
  private overrides: Map<string, FeatureFlag> = new Map();
  private defaults: Map<string, FeatureFlag> = new Map();
  private userFlags: Map<string, Map<string, FeatureFlag>> = new Map();

  /**
   * Set a default flag value.
   * @param key - Flag key
   * @param enabled - Whether the flag is enabled by default
   * @param value - Optional flag value
   */
  setDefault(key: string, enabled: boolean, value?: unknown): void {
    this.defaults.set(key, { key, enabled, value, source: 'default' });
  }

  /**
   * Set a global override (takes precedence over experiments).
   * @param key - Flag key
   * @param enabled - Whether the flag is enabled
   */
  setOverride(key: string, enabled: boolean, value?: unknown): void {
    this.overrides.set(key, { key, enabled, value, source: 'override' });
  }

  /**
   * Apply variant config as feature flags for a user.
   * @param userId - The user ID
   * @param variant - The assigned variant with config
   */
  applyVariant(userId: string, variant: Variant): void {
    if (!variant.config) return;

    if (!this.userFlags.has(userId)) {
      this.userFlags.set(userId, new Map());
    }
    const flags = this.userFlags.get(userId)!;

    for (const [key, value] of Object.entries(variant.config)) {
      flags.set(key, {
        key,
        enabled: Boolean(value),
        value,
        source: 'experiment',
      });
    }
  }

  /**
   * Check if a flag is enabled for a user.
   * Priority: override > experiment > default
   * @param key - Flag key
   * @param userId - The user ID
   * @returns Whether the flag is enabled
   */
  isEnabled(key: string, userId?: string): boolean {
    const override = this.overrides.get(key);
    if (override) return override.enabled;

    if (userId) {
      const userFlag = this.userFlags.get(userId)?.get(key);
      if (userFlag) return userFlag.enabled;
    }

    const defaultFlag = this.defaults.get(key);
    return defaultFlag?.enabled ?? false;
  }

  /**
   * Get the full flag state for a user.
   * @param key - Flag key
   * @param userId - The user ID
   * @returns The complete flag state
   */
  getFlag(key: string, userId?: string): FeatureFlag | undefined {
    const override = this.overrides.get(key);
    if (override) return override;

    if (userId) {
      const userFlag = this.userFlags.get(userId)?.get(key);
      if (userFlag) return userFlag;
    }

    return this.defaults.get(key);
  }
}
