import { NextFunction, Request, Response } from 'express';
import type { EventService } from '../services/EventService.js';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/eventValidators.js';

/**
 * HTTP controller for event management and search endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = createEventSchema.parse(req.body);
      const event = await this.eventService.createEvent(parsed);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  listUpcoming = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.eventService.listUpcomingEvents();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsedQuery = searchEventsQuerySchema.parse(req.query);
      const events = await this.eventService.searchEvents(parsedQuery);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = updateEventSchema.parse(req.body);
      const event = await this.eventService.updateEvent(String(req.params.id), parsed);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully.' });
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = addSeatsSchema.parse(req.body);
      const event = await this.eventService.addSeats(String(req.params.id), parsed.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };
}
