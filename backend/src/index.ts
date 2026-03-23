import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import { requestLogger } from './middleware/requestLogger';
import integrationsRouter from './routes/integrations';
import dataRouter from './routes/data';
import logsRouter from './routes/logs';
import jobsRouter from './routes/jobs';
import metricsRouter from './routes/metrics';
import { startScheduler } from './jobs/syncJob';
import { log } from './utils/logger';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { error: 'Too many requests.' },
}));

app.use(express.json());
app.use(requestLogger);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// to add auth: import { requireAuth } from './middleware/auth' and drop it before each router
app.use('/api/integrations', integrationsRouter);
app.use('/api/data', dataRouter);
app.use('/api/logs', logsRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/metrics', metricsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  log('error', err.message, { stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  log('info', `IntHub API running on port ${PORT}`);
  startScheduler('*/15 * * * *');
});

export default app;
