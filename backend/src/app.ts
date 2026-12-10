import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import eventsRoutes from './routes/events.routes';
import { errorHandler } from './middleware/errorHandler';

const createApp = (): Application => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventsRoutes);

  app.use(errorHandler);

  return app;
};

export default createApp;
