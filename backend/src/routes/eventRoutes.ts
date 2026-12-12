import { RequestHandler, Router } from 'express';
import type { BookingController } from '../controllers/BookingController.js';
import type { EventController } from '../controllers/EventController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

export function createEventRouter(
  controller: EventController,
  bookingController: BookingController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  // All event endpoints are protected.
  router.use(authenticate);

  // Register static '/search' before parameterized '/:id' routes.
  router.get('/search', controller.search);
  router.get('/', controller.listUpcoming);

  router.post('/:id/book', bookingController.book);

  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);

  return router;
}
