export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDateTime: Date;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  event?: BookingEventSummary;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

export interface CreateBookingInput {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
}

export interface IBookingRepository {
  create(input: CreateBookingInput): Promise<BookingRecord>;
  findByUserId(userId: string): Promise<BookingRecord[]>;
  findById(id: string): Promise<BookingRecord | null>;
  markCancelledAtomically(id: string, userId: string): Promise<BookingRecord | null>;
}
