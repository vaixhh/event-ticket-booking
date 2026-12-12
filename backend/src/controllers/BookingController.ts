import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import type { BookingService } from '../services/BookingService.js';
import { bookTicketsSchema } from '../validators/bookingValidators.js';

/**
 * HTTP controller for booking creation, listing, and cancellation.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const parsed = bookTicketsSchema.parse(req.body);
      const booking = await this.bookingService.bookTickets(
        req.user.id,
        String(req.params.id),
        parsed.tickets,
      );
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  };

  listMine = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = await this.bookingService.getUserBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const booking = await this.bookingService.cancelBooking(req.user.id, String(req.params.id));
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
