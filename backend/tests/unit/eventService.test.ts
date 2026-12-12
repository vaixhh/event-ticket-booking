import { beforeEach, describe, expect, it } from 'vitest';
import { EventService } from '../../src/services/EventService.js';
import type {
  CreateEventInput,
  EventRecord,
  EventSearchQuery,
  IEventRepository,
  UpdateEventInput,
} from '../../src/repositories/interfaces/IEventRepository.js';
import { AppError, ConflictError, NotFoundError } from '../../src/errors/AppError.js';

class InMemoryEventRepoStub implements IEventRepository {
  private events: EventRecord[] = [];
  private seq = 1;

  async findById(id: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.id === id) ?? null;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.eventCode.toUpperCase() === eventCode.toUpperCase()) ?? null;
  }

  async create(input: CreateEventInput): Promise<EventRecord> {
    const record: EventRecord = {
      id: `evt-${this.seq++}`,
      eventCode: input.eventCode.toUpperCase(),
      name: input.name,
      venue: input.venue,
      category: input.category,
      eventDateTime: input.eventDateTime,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.events.push(record);
    return record;
  }

  async findUpcoming(now: Date): Promise<EventRecord[]> {
    return this.events
      .filter((e) => e.eventDateTime > now)
      .sort((a, b) => a.eventDateTime.getTime() - b.eventDateTime.getTime());
  }

  async search(query: EventSearchQuery): Promise<EventRecord[]> {
    return this.events.filter((e) => {
      if (query.name && !e.name.toLowerCase().includes(query.name.toLowerCase())) return false;
      if (query.venue && !e.venue.toLowerCase().includes(query.venue.toLowerCase())) return false;
      if (query.category && e.category.toLowerCase() !== query.category.toLowerCase()) return false;
      if (query.startDate && e.eventDateTime < query.startDate) return false;
      if (query.endDate && e.eventDateTime > query.endDate) return false;
      if (query.minPrice !== undefined && e.ticketPrice < query.minPrice) return false;
      if (query.maxPrice !== undefined && e.ticketPrice > query.maxPrice) return false;
      return true;
    });
  }

  async update(id: string, input: UpdateEventInput): Promise<EventRecord | null> {
    const index = this.events.findIndex((e) => e.id === id);
    if (index === -1) return null;
    const current = this.events[index];
    const updated: EventRecord = {
      ...current,
      ...input,
      eventCode: input.eventCode ? input.eventCode.toUpperCase() : current.eventCode,
      updatedAt: new Date(),
    };
    this.events[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const initialLen = this.events.length;
    this.events = this.events.filter((e) => e.id !== id);
    return this.events.length < initialLen;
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

describe('EventService', () => {
  let eventRepo: InMemoryEventRepoStub;
  let eventService: EventService;
  const futureDate = (daysAhead: number) => new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const pastDate = (daysAgo: number) => new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  beforeEach(() => {
    eventRepo = new InMemoryEventRepoStub();
    eventService = new EventService(eventRepo);
  });

  describe('createEvent', () => {
    it('creates an event with a normalized unique eventCode', async () => {
      const created = await eventService.createEvent({
        eventCode: 'conf-2026',
        name: 'Tech Summit',
        venue: 'Grand Hall',
        category: 'conference',
        eventDateTime: futureDate(10),
        ticketPrice: 99.5,
        seatsAvailable: 120,
      });

      expect(created.eventCode).toBe('CONF-2026');
      expect(created.seatsAvailable).toBe(120);
    });

    it('rejects creating a second event with the same eventCode', async () => {
      await eventService.createEvent({
        eventCode: 'CONC-01',
        name: 'Rock Night',
        venue: 'Arena',
        category: 'concert',
        eventDateTime: futureDate(5),
        ticketPrice: 50,
        seatsAvailable: 200,
      });

      await expect(
        eventService.createEvent({
          eventCode: 'conc-01',
          name: 'Another Show',
          venue: 'Club',
          category: 'concert',
          eventDateTime: futureDate(8),
          ticketPrice: 30,
          seatsAvailable: 80,
        }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('listUpcomingEvents', () => {
    it('returns only events scheduled in the future', async () => {
      await eventService.createEvent({
        eventCode: 'PAST-01',
        name: 'Old Show',
        venue: 'Hall A',
        category: 'theatre',
        eventDateTime: pastDate(2),
        ticketPrice: 25,
        seatsAvailable: 10,
      });

      await eventService.createEvent({
        eventCode: 'FUT-01',
        name: 'Upcoming Concert',
        venue: 'Hall B',
        category: 'concert',
        eventDateTime: futureDate(3),
        ticketPrice: 75,
        seatsAvailable: 150,
      });

      const upcoming = await eventService.listUpcomingEvents();
      expect(upcoming).toHaveLength(1);
      expect(upcoming[0].eventCode).toBe('FUT-01');
    });
  });

  describe('updateEvent', () => {
    it('allows updating an event while keeping its own eventCode', async () => {
      const evt = await eventService.createEvent({
        eventCode: 'SPT-10',
        name: 'Championship',
        venue: 'Stadium',
        category: 'sports',
        eventDateTime: futureDate(7),
        ticketPrice: 120,
        seatsAvailable: 500,
      });

      const updated = await eventService.updateEvent(evt.id, {
        eventCode: 'SPT-10',
        ticketPrice: 140,
      });

      expect(updated.ticketPrice).toBe(140);
    });

    it('rejects updating eventCode to a code already owned by another event', async () => {
      const evt1 = await eventService.createEvent({
        eventCode: 'EVT-A',
        name: 'Event A',
        venue: 'Venue A',
        category: 'concert',
        eventDateTime: futureDate(4),
        ticketPrice: 40,
        seatsAvailable: 50,
      });

      await eventService.createEvent({
        eventCode: 'EVT-B',
        name: 'Event B',
        venue: 'Venue B',
        category: 'theatre',
        eventDateTime: futureDate(6),
        ticketPrice: 60,
        seatsAvailable: 50,
      });

      await expect(
        eventService.updateEvent(evt1.id, { eventCode: 'EVT-B' }),
      ).rejects.toThrow(ConflictError);
    });

    it('throws NotFoundError when updating a non-existent event', async () => {
      await expect(
        eventService.updateEvent('missing-id', { name: 'New Name' }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('addSeats', () => {
    it('adds whole positive seats to an existing event', async () => {
      const evt = await eventService.createEvent({
        eventCode: 'ADD-01',
        name: 'Indie Gig',
        venue: 'Echo Room',
        category: 'concert',
        eventDateTime: futureDate(4),
        ticketPrice: 35,
        seatsAvailable: 10,
      });

      const updated = await eventService.addSeats(evt.id, 50);
      expect(updated.seatsAvailable).toBe(60);
    });

    it('rejects non-integer or non-positive seat additions', async () => {
      const evt = await eventService.createEvent({
        eventCode: 'ADD-02',
        name: 'Indie Gig 2',
        venue: 'Echo Room',
        category: 'concert',
        eventDateTime: futureDate(4),
        ticketPrice: 35,
        seatsAvailable: 10,
      });

      await expect(eventService.addSeats(evt.id, 0)).rejects.toThrow(AppError);
      await expect(eventService.addSeats(evt.id, -5)).rejects.toThrow(AppError);
      await expect(eventService.addSeats(evt.id, 2.5)).rejects.toThrow(AppError);
    });
  });

  describe('searchEvents', () => {
    it('filters events by category and price range', async () => {
      await eventService.createEvent({
        eventCode: 'C-LOW',
        name: 'Jazz Evening',
        venue: 'Blue Note',
        category: 'concert',
        eventDateTime: futureDate(5),
        ticketPrice: 30,
        seatsAvailable: 40,
      });
      await eventService.createEvent({
        eventCode: 'C-HIGH',
        name: 'Arena Tour',
        venue: 'Mega Dome',
        category: 'concert',
        eventDateTime: futureDate(9),
        ticketPrice: 250,
        seatsAvailable: 40,
      });

      const results = await eventService.searchEvents({
        category: 'concert',
        minPrice: 20,
        maxPrice: 100,
      });

      expect(results).toHaveLength(1);
      expect(results[0].eventCode).toBe('C-LOW');
    });
  });
});
