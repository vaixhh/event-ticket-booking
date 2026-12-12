export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | 'other';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory | string;
  eventDateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory | string;
  eventDateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory | string;
  eventDateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchQuery {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface IEventRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  create(input: CreateEventInput): Promise<EventRecord>;
  findUpcoming(now: Date): Promise<EventRecord[]>;
  search(query: EventSearchQuery): Promise<EventRecord[]>;
  update(id: string, input: UpdateEventInput): Promise<EventRecord | null>;
  delete(id: string): Promise<boolean>;
  incrementSeats(id: string, seats: number): Promise<EventRecord | null>;
  reserveSeatsAtomically(id: string, tickets: number, now: Date): Promise<EventRecord | null>;
}
