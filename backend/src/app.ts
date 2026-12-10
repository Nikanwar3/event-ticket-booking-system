import express, { Application, Request, Response } from 'express';
import cors from 'cors';

const createApp = (): Application => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  return app;
};

export default createApp;
