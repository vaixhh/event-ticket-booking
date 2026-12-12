import { Types } from 'mongoose';
import { BookingDocument, BookingModel } from '../models/BookingModel.js';
import type { EventDocument } from '../models/EventModel.js';
import type {
  BookingRecord,
  CreateBookingInput,
  IBookingRepository,
} from './interfaces/IBookingRepository.js';

function isPopulatedEvent(value: Types.ObjectId | EventDocument): value is EventDocument {
  return typeof value === 'object' && value !== null && 'eventCode' in value;
}

function mapBooking(doc: BookingDocument): BookingRecord {
  const rawEvent = doc.event as Types.ObjectId | EventDocument;
  const eventSummary = isPopulatedEvent(rawEvent)
    ? {
        id: rawEvent._id.toString(),
        eventCode: rawEvent.eventCode,
        name: rawEvent.name,
        venue: rawEvent.venue,
        category: rawEvent.category,
        eventDateTime: rawEvent.eventDateTime,
      }
    : undefined;

  return {
    id: doc._id.toString(),
    userId: doc.user.toString(),
    eventId: isPopulatedEvent(rawEvent) ? rawEvent._id.toString() : rawEvent.toString(),
    event: eventSummary,
    tickets: doc.tickets,
    totalPrice: doc.totalPrice,
    bookedAt: doc.bookedAt,
    status: doc.status,
  };
}

/**
 * Mongoose-backed implementation of IBookingRepository.
 */
export class MongooseBookingRepository implements IBookingRepository {
  async create(input: CreateBookingInput): Promise<BookingRecord> {
    const doc = await BookingModel.create({
      user: input.userId,
      event: input.eventId,
      tickets: input.tickets,
      totalPrice: input.totalPrice,
      bookedAt: new Date(),
      status: 'confirmed',
    });
    await doc.populate('event', 'eventCode name venue category eventDateTime');
    return mapBooking(doc);
  }

  async findByUserId(userId: string): Promise<BookingRecord[]> {
    const docs = await BookingModel.find({ user: userId })
      .populate('event', 'eventCode name venue category eventDateTime')
      .sort({ bookedAt: -1 });
    return docs.map(mapBooking);
  }

  async findById(id: string): Promise<BookingRecord | null> {
    const doc = await BookingModel.findById(id);
    return doc ? mapBooking(doc) : null;
  }

  async markCancelledAtomically(id: string, userId: string): Promise<BookingRecord | null> {
    const doc = await BookingModel.findOneAndUpdate(
      { _id: id, user: userId, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { new: true },
    ).populate('event', 'eventCode name venue category eventDateTime');
    return doc ? mapBooking(doc) : null;
  }
}
