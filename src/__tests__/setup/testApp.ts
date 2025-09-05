import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { taskRoutes } from '../../routes/taskRoutes';
import { authRoutes } from '../../routes/authRoutes';
import { errorHandler } from '../../middleware/errorHandler';

const createTestApp = () => {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);

  app.use(errorHandler);

  return app;
};

export { createTestApp };