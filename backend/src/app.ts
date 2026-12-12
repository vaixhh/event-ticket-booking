import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { AuthController } from './controllers/AuthController.js';
import { BookingController } from './controllers/BookingController.js';
import { EventController } from './controllers/EventController.js';
import { createAuthenticateMiddleware } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import { MongooseBookingRepository } from './repositories/MongooseBookingRepository.js';
import { MongooseEventRepository } from './repositories/MongooseEventRepository.js';
import { MongooseUserRepository } from './repositories/MongooseUserRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { AuthService } from './services/AuthService.js';
import { BookingService } from './services/BookingService.js';
import { EventService } from './services/EventService.js';

/**
 * Creates and configures the Express application instance without binding a port.
 * Separating app creation from server startup enables clean HTTP integration testing.
 */
export function createApp(): Express {
  const app = express();

  const userRepository = new MongooseUserRepository();
  const eventRepository = new MongooseEventRepository();
  const bookingRepository = new MongooseBookingRepository();

  const authService = new AuthService(userRepository, env.jwtSecret, env.jwtExpiresIn);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);
  const authenticate = createAuthenticateMiddleware(authService);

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
  app.use('/api/events', createEventRouter(eventController, bookingController, authenticate));
  app.use('/api/bookings', createBookingRouter(bookingController, authenticate));

  app.use(errorHandler);

  return app;
}
