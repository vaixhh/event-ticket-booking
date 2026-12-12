import { AppError, ConflictError, NotFoundError } from '../errors/AppError.js';
import type {
  CreateEventInput,
  EventRecord,
  EventSearchQuery,
  IEventRepository,
  UpdateEventInput,
} from '../repositories/interfaces/IEventRepository.js';

/**
 * Encapsulates business rules for managing and querying events.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    const normalizedCode = input.eventCode.toUpperCase().trim();
    const existing = await this.eventRepository.findByEventCode(normalizedCode);

    if (existing) {
      throw new ConflictError(`Event code '${normalizedCode}' already exists.`);
    }

    if (!Number.isInteger(input.seatsAvailable) || input.seatsAvailable < 0) {
      throw new AppError('Seats available must be a whole number of at least 0.', 400);
    }

    if (input.ticketPrice < 0) {
      throw new AppError('Ticket price cannot be negative.', 400);
    }

    return this.eventRepository.create({
      ...input,
      eventCode: normalizedCode,
    });
  }

  async listUpcomingEvents(now = new Date()): Promise<EventRecord[]> {
    return this.eventRepository.findUpcoming(now);
  }

  async searchEvents(query: EventSearchQuery): Promise<EventRecord[]> {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new AppError('minPrice cannot be greater than maxPrice.', 400);
    }

    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      throw new AppError('startDate cannot be after endDate.', 400);
    }

    return this.eventRepository.search(query);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found.');
    }

    if (input.eventCode !== undefined) {
      const normalizedCode = input.eventCode.toUpperCase().trim();
      const duplicate = await this.eventRepository.findByEventCode(normalizedCode);
      if (duplicate && duplicate.id !== id) {
        throw new ConflictError(`Event code '${normalizedCode}' is already in use by another event.`);
      }
      input.eventCode = normalizedCode;
    }

    if (
      input.seatsAvailable !== undefined &&
      (!Number.isInteger(input.seatsAvailable) || input.seatsAvailable < 0)
    ) {
      throw new AppError('Seats available must be a whole number of at least 0.', 400);
    }

    if (input.ticketPrice !== undefined && input.ticketPrice < 0) {
      throw new AppError('Ticket price cannot be negative.', 400);
    }

    const updated = await this.eventRepository.update(id, input);
    if (!updated) {
      throw new NotFoundError('Event not found.');
    }
    return updated;
  }

  async deleteEvent(id: string): Promise<void> {
    const deleted = await this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found.');
    }
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new AppError('Seats to add must be a whole number of at least 1.', 400);
    }

    const updated = await this.eventRepository.incrementSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found.');
    }
    return updated;
  }
}
