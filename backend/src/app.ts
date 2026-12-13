import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import eventsRoutes from './routes/events.routes';
import bookingsRoutes from './routes/bookings.routes';
import { errorHandler } from './middleware/errorHandler';

// A comma-separated allowlist (FRONTEND_ORIGIN="https://a.com,https://b.com").
// Falls back to allowing any origin, which is fine for a demo deployment but
// should be set explicitly once a real frontend origin is known.
const allowedOrigins = process.env.FRONTEND_ORIGIN?.split(',').map((o) => o.trim());

const createApp = (): Application => {
  const app = express();

  app.use(cors(allowedOrigins ? { origin: allowedOrigins } : {}));
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventsRoutes);
  app.use('/api/bookings', bookingsRoutes);

  app.use(errorHandler);

  return app;
};

export default createApp;
