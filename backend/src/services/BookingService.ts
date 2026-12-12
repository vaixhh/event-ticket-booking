import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../errors/AppError.js';
import type { BookingRecord, IBookingRepository } from '../repositories/interfaces/IBookingRepository.js';
import type { IEventRepository } from '../repositories/interfaces/IEventRepository.js';

/**
 * Enforces all ticket booking and cancellation business rules.
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository,
  ) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingRecord> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new AppError('Ticket count must be a whole number of at least 1.', 400);
    }

    const now = new Date();
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found.');
    }

    if (event.eventDateTime <= now) {
      throw new AppError('Cannot book tickets for an event that has already started or passed.', 400);
    }

    if (tickets > event.seatsAvailable) {
      throw new AppError(
        `Requested ${tickets} ticket(s), but only ${event.seatsAvailable} seat(s) remain.`,
        400,
      );
    }

    // Atomically reserve seats to guard against concurrent overselling.
    const reservedEvent = await this.eventRepository.reserveSeatsAtomically(eventId, tickets, now);
    if (!reservedEvent) {
      throw new ConflictError('Unable to complete booking: insufficient seats or event has already started.');
    }

    const totalPrice = Number((reservedEvent.ticketPrice * tickets).toFixed(2));

    try {
      return await this.bookingRepository.create({
        userId,
        eventId,
        tickets,
        totalPrice,
      });
    } catch (err) {
      // Compensate seat reservation if persisting the booking fails.
      await this.eventRepository.incrementSeats(eventId, tickets);
      throw err;
    }
  }

  async getUserBookings(userId: string): Promise<BookingRecord[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingRecord> {
    const existing = await this.bookingRepository.findById(bookingId);
    if (!existing) {
      throw new NotFoundError('Booking not found.');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings.');
    }

    if (existing.status === 'cancelled') {
      throw new ConflictError('Booking has already been cancelled.');
    }

    const event = await this.eventRepository.findById(existing.eventId);
    if (!event) {
      throw new NotFoundError('Associated event no longer exists.');
    }

    if (event.eventDateTime <= new Date()) {
      throw new AppError('Bookings cannot be cancelled after the event has started.', 400);
    }

    const cancelled = await this.bookingRepository.markCancelledAtomically(bookingId, userId);
    if (!cancelled) {
      throw new ConflictError('Booking has already been cancelled.');
    }

    await this.eventRepository.incrementSeats(existing.eventId, existing.tickets);
    return cancelled;
  }
}
