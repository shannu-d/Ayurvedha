import { Request, Response } from 'express';
import { doshaQuizService } from '../services/doshaQuizService';

export const doshaQuizController = {
  /**
   * POST /api/quiz/dosha/analyze
   * Body: { session?: object, answer?: { questionId, optionId } }
   */
  async analyze(req: Request, res: Response): Promise<void> {
    try {
      const { session, answer } = req.body || {};

      const result = doshaQuizService.analyze({ session, answer });

      res.status(200).json(result);
    } catch (error: any) {
      if (error?.message === 'Invalid questionId' || error?.message === 'Invalid optionId' || error?.message === 'Question already answered') {
        res.status(400).json({ message: error.message });
        return;
      }

      console.error('Dosha quiz analyze error:', error);
      res.status(500).json({ message: 'Failed to analyze dosha quiz step' });
    }
  },
};
