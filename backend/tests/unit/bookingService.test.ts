import { beforeEach, describe, expect, it } from 'vitest';
import { BookingService } from '../../src/services/BookingService.js';
import type {
  BookingRecord,
  CreateBookingInput,
  IBookingRepository,
} from '../../src/repositories/interfaces/IBookingRepository.js';
import type {
  CreateEventInput,
  EventRecord,
  EventSearchQuery,
  IEventRepository,
  UpdateEventInput,
} from '../../src/repositories/interfaces/IEventRepository.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../src/errors/AppError.js';

class InMemoryEventRepoStub implements IEventRepository {
  public events: EventRecord[] = [];
  private seq = 1;

  async findById(id: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.id === id) ?? null;
  }
  async findByEventCode(code: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.eventCode === code) ?? null;
  }
  async create(input: CreateEventInput): Promise<EventRecord> {
    const rec: EventRecord = {
      id: `evt-${this.seq++}`,
      ...input,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.events.push(rec);
    return rec;
  }
  async findUpcoming(now: Date): Promise<EventRecord[]> {
    return this.events.filter((e) => e.eventDateTime > now);
  }
  async search(_q: EventSearchQuery): Promise<EventRecord[]> {
    return this.events;
  }
  async update(_id: string, _input: UpdateEventInput): Promise<EventRecord | null> {
    return null;
  }
  async delete(_id: string): Promise<boolean> {
    return false;
  }
  async incrementSeats(id: string, seats: number): Promise<EventRecord | null> {
    const evt = await this.findById(id);
    if (!evt) return null;
    evt.seatsAvailable += seats;
    return evt;
  }
  async reserveSeatsAtomically(id: string, tickets: number, now: Date): Promise<EventRecord | null> {
    const evt = this.events.find(
      (e) => e.id === id && e.seatsAvailable >= tickets && e.eventDateTime > now,
    );
    if (!evt) return null;
    evt.seatsAvailable -= tickets;
    return evt;
  }
}

class InMemoryBookingRepoStub implements IBookingRepository {
  public bookings: BookingRecord[] = [];
  private seq = 1;

  async create(input: CreateBookingInput): Promise<BookingRecord> {
    const rec: BookingRecord = {
      id: `bkg-${this.seq++}`,
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPrice: input.totalPrice,
      bookedAt: new Date(),
      status: 'confirmed',
    };
    this.bookings.push(rec);
    return rec;
  }

  async findByUserId(userId: string): Promise<BookingRecord[]> {
    return this.bookings.filter((b) => b.userId === userId);
  }

  async findById(id: string): Promise<BookingRecord | null> {
    return this.bookings.find((b) => b.id === id) ?? null;
  }

  async markCancelledAtomically(id: string, userId: string): Promise<BookingRecord | null> {
    const booking = this.bookings.find(
      (b) => b.id === id && b.userId === userId && b.status === 'confirmed',
    );
    if (!booking) return null;
    booking.status = 'cancelled';
    return booking;
  }
}

describe('BookingService', () => {
  let eventRepo: InMemoryEventRepoStub;
  let bookingRepo: InMemoryBookingRepoStub;
  let bookingService: BookingService;

  const futureDate = (daysAhead: number) => new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const pastDate = (daysAgo: number) => new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  beforeEach(() => {
    eventRepo = new InMemoryEventRepoStub();
    bookingRepo = new InMemoryBookingRepoStub();
    bookingService = new BookingService(bookingRepo, eventRepo);
  });

  describe('bookTickets', () => {
    it('books valid tickets, calculates totalPrice, and decrements seatsAvailable', async () => {
      const evt = await eventRepo.create({
        eventCode: 'LIVE-01',
        name: 'Symphony Night',
        venue: 'Opera House',
        category: 'concert',
        eventDateTime: futureDate(5),
        ticketPrice: 80,
        seatsAvailable: 20,
      });

      const booking = await bookingService.bookTickets('user-1', evt.id, 3);

      expect(booking.userId).toBe('user-1');
      expect(booking.eventId).toBe(evt.id);
      expect(booking.tickets).toBe(3);
      expect(booking.totalPrice).toBe(240);
      expect(booking.status).toBe('confirmed');

      const updatedEvent = await eventRepo.findById(evt.id);
      expect(updatedEvent?.seatsAvailable).toBe(17);
    });

    it('rejects non-integer, zero, or negative ticket counts without changing seats', async () => {
      const evt = await eventRepo.create({
        eventCode: 'LIVE-02',
        name: 'Jazz Fest',
        venue: 'Park Stage',
        category: 'concert',
        eventDateTime: futureDate(3),
        ticketPrice: 50,
        seatsAvailable: 10,
      });

      await expect(bookingService.bookTickets('user-1', evt.id, 0)).rejects.toThrow(AppError);
      await expect(bookingService.bookTickets('user-1', evt.id, -2)).rejects.toThrow(AppError);
      await expect(bookingService.bookTickets('user-1', evt.id, 1.5)).rejects.toThrow(AppError);

      expect((await eventRepo.findById(evt.id))?.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seatsAvailable without changing seats', async () => {
      const evt = await eventRepo.create({
        eventCode: 'LIVE-03',
        name: 'Comedy Special',
        venue: 'Laugh Club',
        category: 'theatre',
        eventDateTime: futureDate(2),
        ticketPrice: 40,
        seatsAvailable: 2,
      });

      await expect(bookingService.bookTickets('user-1', evt.id, 3)).rejects.toThrow(AppError);
      expect((await eventRepo.findById(evt.id))?.seatsAvailable).toBe(2);
    });

    it('rejects booking an event that has already passed', async () => {
      const evt = await eventRepo.create({
        eventCode: 'PAST-01',
        name: 'Yesterday Show',
        venue: 'Old Hall',
        category: 'conference',
        eventDateTime: pastDate(1),
        ticketPrice: 100,
        seatsAvailable: 25,
      });

      await expect(bookingService.bookTickets('user-1', evt.id, 2)).rejects.toThrow(AppError);
      expect((await eventRepo.findById(evt.id))?.seatsAvailable).toBe(25);
    });

    it('throws NotFoundError when event does not exist', async () => {
      await expect(bookingService.bookTickets('user-1', 'missing-evt', 1)).rejects.toThrow(NotFoundError);
    });
  });

  describe('cancelBooking', () => {
    it('cancels own booking before event start and returns tickets to seatsAvailable', async () => {
      const evt = await eventRepo.create({
        eventCode: 'CANC-01',
        name: 'Tech Conf',
        venue: 'Convention Center',
        category: 'conference',
        eventDateTime: futureDate(4),
        ticketPrice: 150,
        seatsAvailable: 10,
      });

      const booking = await bookingService.bookTickets('user-1', evt.id, 4);
      expect((await eventRepo.findById(evt.id))?.seatsAvailable).toBe(6);

      const cancelled = await bookingService.cancelBooking('user-1', booking.id);
      expect(cancelled.status).toBe('cancelled');
      expect((await eventRepo.findById(evt.id))?.seatsAvailable).toBe(10);
    });

    it('rejects cancellation by a different user with ForbiddenError', async () => {
      const evt = await eventRepo.create({
        eventCode: 'CANC-02',
        name: 'Rock Show',
        venue: 'Club X',
        category: 'concert',
        eventDateTime: futureDate(4),
        ticketPrice: 60,
        seatsAvailable: 10,
      });

      const booking = await bookingService.bookTickets('user-1', evt.id, 2);

      await expect(bookingService.cancelBooking('user-2', booking.id)).rejects.toThrow(ForbiddenError);
      expect((await eventRepo.findById(evt.id))?.seatsAvailable).toBe(8);
    });

    it('rejects cancelling a booking twice', async () => {
      const evt = await eventRepo.create({
        eventCode: 'CANC-03',
        name: 'Derby Match',
        venue: 'National Stadium',
        category: 'sports',
        eventDateTime: futureDate(6),
        ticketPrice: 90,
        seatsAvailable: 15,
      });

      const booking = await bookingService.bookTickets('user-1', evt.id, 3);
      await bookingService.cancelBooking('user-1', booking.id);

      await expect(bookingService.cancelBooking('user-1', booking.id)).rejects.toThrow(ConflictError);
      expect((await eventRepo.findById(evt.id))?.seatsAvailable).toBe(15);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const evt = await eventRepo.create({
        eventCode: 'CANC-04',
        name: 'Started Event',
        venue: 'Arena',
        category: 'sports',
        eventDateTime: futureDate(1),
        ticketPrice: 50,
        seatsAvailable: 10,
      });

      const booking = await bookingService.bookTickets('user-1', evt.id, 2);
      // Simulate event start time having passed before cancellation attempt
      evt.eventDateTime = pastDate(1);

      await expect(bookingService.cancelBooking('user-1', booking.id)).rejects.toThrow(AppError);
      expect((await eventRepo.findById(evt.id))?.seatsAvailable).toBe(8);
    });
  });

  describe('getUserBookings', () => {
    it('returns only bookings belonging to the requesting user', async () => {
      const evt = await eventRepo.create({
        eventCode: 'LIST-01',
        name: 'Expo',
        venue: 'Hall C',
        category: 'conference',
        eventDateTime: futureDate(5),
        ticketPrice: 25,
        seatsAvailable: 30,
      });

      await bookingService.bookTickets('user-1', evt.id, 1);
      await bookingService.bookTickets('user-2', evt.id, 2);

      const user1Bookings = await bookingService.getUserBookings('user-1');
      expect(user1Bookings).toHaveLength(1);
      expect(user1Bookings[0].userId).toBe('user-1');
    });
  });
});
