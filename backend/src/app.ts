import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { AuthController } from './controllers/AuthController.js';
import { errorHandler } from './middleware/errorHandler.js';
import { MongooseUserRepository } from './repositories/MongooseUserRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { AuthService } from './services/AuthService.js';

/**
 * Creates and configures the Express application instance without binding a port.
 * Separating app creation from server startup enables clean HTTP integration testing.
 */
export function createApp(): Express {
  const app = express();

  const userRepository = new MongooseUserRepository();
  const authService = new AuthService(userRepository, env.jwtSecret, env.jwtExpiresIn);
  const authController = new AuthController(authService);

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin.split(',').map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);

  return app;
}
