import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { initializeModel } from './server/model/classifier.ts';
import { createAnalyzeRouter } from './server/routes/analyze.ts';

const PORT = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const startedAt = Date.now();

  // Train TF-IDF + Multinomial Naive Bayes classifier when the backend starts
  const datasetPath = path.resolve(process.cwd(), 'server/data/train.csv');
  const modelBundle = initializeModel(datasetPath, 0.2);

  console.log(
    `[Mood Weather Station] Trained Multinomial Naive Bayes on ${modelBundle.datasetSummary.totalSamples} sentences ` +
      `(${modelBundle.datasetSummary.coreSamples} core, ${modelBundle.datasetSummary.studentSamples} student) · ` +
      `Vocabulary: ${modelBundle.datasetSummary.vocabularySize} terms · ` +
      `Held-out 80/20 accuracy: ${(modelBundle.evaluation.accuracy * 100).toFixed(1)}%`,
  );

  app.use(express.json({ limit: '16kb' }));

  // Graceful handling for malformed JSON payloads
  app.use((err: Error & { status?: number }, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON in request body.' });
      return;
    }
    next(err);
  });

  // Health check endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      modelTrained: modelBundle.classifier.isTrained,
      categories: modelBundle.datasetSummary.classDistribution.length,
      totalSamples: modelBundle.datasetSummary.totalSamples,
      vocabularySize: modelBundle.datasetSummary.vocabularySize,
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    });
  });

  // Primary API routes (mounted at root for /analyze and under /api for clean REST usage)
  const analyzeRouter = createAnalyzeRouter(modelBundle);
  app.use('/', analyzeRouter);
  app.use('/api', analyzeRouter);

  // Return 404 JSON for unknown API paths
  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  // Global error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]:', err);
    res.status(500).json({ error: 'Unexpected server error.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Mood Weather Station] Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Mood Weather Station] Failed to start server:', err);
  process.exit(1);
});
