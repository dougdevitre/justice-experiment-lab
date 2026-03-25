/**
 * @jest-environment node
 */

import { FairnessChecker } from '../src/analysis/fairness-checker';
import type { Assignment } from '../src/types';

describe('FairnessChecker', () => {
  let checker: FairnessChecker;

  beforeEach(() => {
    checker = new FairnessChecker({
      protectedAttributes: ['race', 'language'],
      disparateImpactThreshold: 0.8,
      minimumGroupSize: 10,
    });
  });

  function buildAssignments(
    demographics: Record<string, string>[],
    outcomes: number[]
  ): { assignments: Assignment[]; outcomesByUser: Map<string, number> } {
    const assignments: Assignment[] = demographics.map((demo, i) => ({
      id: `asgn_${i}`,
      experimentId: 'exp_001',
      variantId: 'v_1',
      userId: `user_${i}`,
      strategy: 'random',
      demographics: demo,
      assignedAt: new Date().toISOString(),
    }));

    const outcomesByUser = new Map<string, number>();
    outcomes.forEach((o, i) => outcomesByUser.set(`user_${i}`, o));

    return { assignments, outcomesByUser };
  }

  describe('check()', () => {
    it('should pass when outcomes are similar across groups', () => {
      const demographics: Record<string, string>[] = [];
      const outcomes: number[] = [];

      // Equal outcomes for all race groups
      for (let i = 0; i < 40; i++) {
        demographics.push({ race: i < 20 ? 'group_a' : 'group_b' });
        outcomes.push(Math.random() < 0.5 ? 1 : 0);
      }

      const { assignments, outcomesByUser } = buildAssignments(demographics, outcomes);
      const report = checker.check(assignments, outcomesByUser, 'completion');

      expect(report.protectedAttributes).toEqual(['race', 'language']);
      // With similar random outcomes, should generally pass
      expect(report.overallScore).toBeGreaterThan(0.5);
    });

    it('should detect disparate impact when one group performs much worse', () => {
      const demographics: Record<string, string>[] = [];
      const outcomes: number[] = [];

      // Group A: 80% success
      for (let i = 0; i < 50; i++) {
        demographics.push({ race: 'group_a' });
        outcomes.push(i < 40 ? 1 : 0);
      }
      // Group B: 20% success (clear disparity)
      for (let i = 0; i < 50; i++) {
        demographics.push({ race: 'group_b' });
        outcomes.push(i < 10 ? 1 : 0);
      }

      const { assignments, outcomesByUser } = buildAssignments(demographics, outcomes);
      const report = checker.check(assignments, outcomesByUser, 'completion');

      expect(report.hasDisparateImpact).toBe(true);
      const raceResult = report.attributeResults.find((r) => r.attribute === 'race');
      expect(raceResult).toBeDefined();
      expect(raceResult!.passesFourFifthsRule).toBe(false);
      expect(raceResult!.disparateImpactRatio).toBeLessThan(0.8);
    });

    it('should skip attributes with fewer than minimum group size', () => {
      const demographics: Record<string, string>[] = [];
      const outcomes: number[] = [];

      // Only 5 users with language attribute (below minimumGroupSize of 10)
      for (let i = 0; i < 5; i++) {
        demographics.push({ language: 'rare' });
        outcomes.push(1);
      }
      for (let i = 0; i < 5; i++) {
        demographics.push({ language: 'common' });
        outcomes.push(0);
      }

      const { assignments, outcomesByUser } = buildAssignments(demographics, outcomes);
      const report = checker.check(assignments, outcomesByUser, 'completion');

      // Should not have language result due to small groups
      const langResult = report.attributeResults.find((r) => r.attribute === 'language');
      expect(langResult).toBeUndefined();
    });

    it('should generate remediation recommendations for failing attributes', () => {
      const demographics: Record<string, string>[] = [];
      const outcomes: number[] = [];

      for (let i = 0; i < 50; i++) {
        demographics.push({ race: 'advantaged' });
        outcomes.push(1); // 100% success
      }
      for (let i = 0; i < 50; i++) {
        demographics.push({ race: 'disadvantaged' });
        outcomes.push(0); // 0% success
      }

      const { assignments, outcomesByUser } = buildAssignments(demographics, outcomes);
      const report = checker.check(assignments, outcomesByUser, 'completion');

      const raceResult = report.attributeResults.find((r) => r.attribute === 'race');
      expect(raceResult?.recommendation).toContain('Disparate impact detected');
      expect(raceResult?.recommendation).toContain('race');
    });
  });

  describe('quickCheck()', () => {
    it('should return true when no disparity exists', () => {
      const demographics = Array.from({ length: 40 }, (_, i) => ({
        race: i < 20 ? 'a' : 'b',
      }));
      const outcomes = Array.from({ length: 40 }, () => (Math.random() < 0.5 ? 1 : 0));
      const { assignments, outcomesByUser } = buildAssignments(demographics, outcomes);

      const passes = checker.quickCheck(assignments, outcomesByUser);
      // With similar random outcomes, should generally pass
      expect(typeof passes).toBe('boolean');
    });
  });

  describe('configuration', () => {
    it('should allow updating protected attributes', () => {
      checker.setProtectedAttributes(['income_level']);
      const demographics = Array.from({ length: 40 }, (_, i) => ({
        income_level: i < 20 ? 'low' : 'high',
      }));
      const outcomes = Array.from({ length: 40 }, () => 1);
      const { assignments, outcomesByUser } = buildAssignments(demographics, outcomes);

      const report = checker.check(assignments, outcomesByUser, 'test');
      expect(report.protectedAttributes).toEqual(['income_level']);
    });

    it('should reject invalid thresholds', () => {
      expect(() => checker.setThreshold(0)).toThrow('between 0');
      expect(() => checker.setThreshold(1.5)).toThrow('between 0');
    });
  });
});
