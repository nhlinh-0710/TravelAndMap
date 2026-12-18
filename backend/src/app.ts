import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/authRoutes.js';
import { communityRouter } from './routes/communityRoutes.js';
import { companionRouter } from './routes/companionRoutes.js';
import { currencyRouter } from './routes/currencyRoutes.js';
import { destinationRouter } from './routes/destinationRoutes.js';
import { flightRouter } from './routes/flightRoutes.js';
import { foodRouter } from './routes/foodRoutes.js';
import { mysteryRouter } from './routes/mysteryRoutes.js';
import { plannerRouter } from './routes/plannerRoutes.js';
import { tourRouter } from './routes/tourRoutes.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'TravelAndMap API v2.0' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/destinations', destinationRouter);
  app.use('/api/tours', tourRouter);
  app.use('/api/planner', plannerRouter);
  app.use('/api/flights', flightRouter);
  app.use('/api/mystery', mysteryRouter);
  app.use('/api/currency', currencyRouter);
  app.use('/api/community', communityRouter);
  app.use('/api/food', foodRouter);
  app.use('/api/companions', companionRouter);

  app.use(errorHandler);
  return app;
}
