import { Router, type Request, type Response } from 'express';
import type { ModelBundle } from '../model/classifier.ts';
import { MOOD_DEFINITIONS, MOOD_ORDER } from '../moodConfig.ts';

const MAX_TEXT_LENGTH = 500;
const MIN_TEXT_LENGTH = 2;

export function createAnalyzeRouter(modelBundle: ModelBundle): Router {
  const router = Router();

  router.post('/analyze', (req: Request, res: Response) => {
    try {
      const body = req.body as { text?: unknown } | undefined;

      if (!body || typeof body.text !== 'string') {
        res.status(400).json({
          error: 'Invalid request body. Please provide a "text" string.',
        });
        return;
      }

      const trimmed = body.text.trim();

      if (trimmed.length === 0) {
        res.status(400).json({
          error: 'Please enter a sentence before analyzing its mood.',
        });
        return;
      }

      if (trimmed.length < MIN_TEXT_LENGTH) {
        res.status(400).json({
          error: 'Sentence is too short. Please enter at least 2 characters.',
        });
        return;
      }

      if (trimmed.length > MAX_TEXT_LENGTH) {
        res.status(400).json({
          error: `Sentence is too long. Please keep your input under ${MAX_TEXT_LENGTH} characters.`,
        });
        return;
      }

      if (!/[a-zA-Z]/.test(trimmed)) {
        res.status(400).json({
          error: 'Please include English words so the classifier can analyze your mood.',
        });
        return;
      }

      const prediction = modelBundle.classifier.predict(trimmed);

      res.status(200).json(prediction);
    } catch (err) {
      console.error('Error in POST /analyze:', err);
      res.status(500).json({
        error: 'Unable to analyze sentence due to an internal server error.',
      });
    }
  });

  router.get('/model-info', (_req: Request, res: Response) => {
    res.status(200).json({
      model: {
        name: 'TF-IDF + Multinomial Naive Bayes',
        preprocessing: [
          'Lowercase normalization',
          'Contraction expansion',
          'Punctuation cleaning',
          'Stopword filtering (preserving negation words)',
          'Unigram & bigram tokenization',
        ],
        featureExtraction: 'Sublinear TF-IDF with L2 normalization and smooth IDF',
        classifier: `Multinomial Naive Bayes (Laplace smoothing α = ${modelBundle.datasetSummary.alpha})`,
      },
      moods: MOOD_ORDER.map((mood) => MOOD_DEFINITIONS[mood]),
      dataset: modelBundle.datasetSummary,
      evaluation: modelBundle.evaluation,
    });
  });

  return router;
}
