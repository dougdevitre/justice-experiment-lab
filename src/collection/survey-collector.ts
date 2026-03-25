/**
 * @module SurveyCollector
 * @description Collects in-experiment survey responses for measuring
 * qualitative outcomes like user satisfaction and perceived fairness.
 */

import { v4 as uuid } from 'uuid';

/** A survey response record */
export interface SurveyResponse {
  id: string;
  experimentId: string;
  variantId: string;
  userId: string;
  questionId: string;
  answer: string;
  rating?: number;
  submittedAt: string;
}

/**
 * SurveyCollector manages in-experiment survey responses.
 */
export class SurveyCollector {
  private responses: SurveyResponse[] = [];

  /**
   * Record a survey response.
   * @param experimentId - The experiment ID
   * @param variantId - The user's variant
   * @param userId - The respondent
   * @param questionId - Which question was answered
   * @param answer - The text answer
   * @param rating - Optional numeric rating (e.g., 1-5)
   */
  record(
    experimentId: string,
    variantId: string,
    userId: string,
    questionId: string,
    answer: string,
    rating?: number
  ): SurveyResponse {
    const response: SurveyResponse = {
      id: uuid(),
      experimentId,
      variantId,
      userId,
      questionId,
      answer,
      rating,
      submittedAt: new Date().toISOString(),
    };
    this.responses.push(response);
    return response;
  }

  /**
   * Get all responses for an experiment, optionally filtered by question.
   */
  query(experimentId: string, questionId?: string): SurveyResponse[] {
    return this.responses.filter(
      (r) =>
        r.experimentId === experimentId &&
        (!questionId || r.questionId === questionId)
    );
  }

  /**
   * Compute average rating by variant for a question.
   */
  averageRatingByVariant(
    experimentId: string,
    questionId: string
  ): Record<string, { average: number; count: number }> {
    const data: Record<string, { sum: number; count: number }> = {};

    for (const r of this.responses) {
      if (r.experimentId !== experimentId || r.questionId !== questionId) continue;
      if (r.rating === undefined) continue;
      if (!data[r.variantId]) data[r.variantId] = { sum: 0, count: 0 };
      data[r.variantId].sum += r.rating;
      data[r.variantId].count += 1;
    }

    const result: Record<string, { average: number; count: number }> = {};
    for (const [variant, { sum, count }] of Object.entries(data)) {
      result[variant] = { average: sum / count, count };
    }
    return result;
  }
}
