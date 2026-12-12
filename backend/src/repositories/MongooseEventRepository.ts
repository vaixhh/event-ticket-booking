import { FilterQuery } from 'mongoose';
import { EventDocument, EventModel } from '../models/EventModel.js';
import type {
  CreateEventInput,
  EventRecord,
  EventSearchQuery,
  IEventRepository,
  UpdateEventInput,
} from './interfaces/IEventRepository.js';

function mapEvent(doc: EventDocument): EventRecord {
  return {
    id: doc._id.toString(),
    eventCode: doc.eventCode,
    name: doc.name,
    venue: doc.venue,
    category: doc.category,
    eventDateTime: doc.eventDateTime,
    ticketPrice: doc.ticketPrice,
    seatsAvailable: doc.seatsAvailable,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Mongoose-backed implementation of IEventRepository with atomic seat operations.
 */
export class MongooseEventRepository implements IEventRepository {
  async findById(id: string): Promise<EventRecord | null> {
    const doc = await EventModel.findById(id);
    return doc ? mapEvent(doc) : null;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const doc = await EventModel.findOne({ eventCode: eventCode.toUpperCase().trim() });
    return doc ? mapEvent(doc) : null;
  }

  async create(input: CreateEventInput): Promise<EventRecord> {
    const doc = await EventModel.create({
      ...input,
      eventCode: input.eventCode.toUpperCase().trim(),
      category: input.category.toLowerCase().trim(),
    });
    return mapEvent(doc);
  }

  async findUpcoming(now: Date): Promise<EventRecord[]> {
    const docs = await EventModel.find({ eventDateTime: { $gt: now } }).sort({ eventDateTime: 1 });
    return docs.map(mapEvent);
  }

  async search(query: EventSearchQuery): Promise<EventRecord[]> {
    const filter: FilterQuery<EventDocument> = {};

    if (query.name) {
      filter.name = { $regex: escapeRegex(query.name.trim()), $options: 'i' };
    }
    if (query.venue) {
      filter.venue = { $regex: escapeRegex(query.venue.trim()), $options: 'i' };
    }
    if (query.category) {
      filter.category = query.category.toLowerCase().trim();
    }
    if (query.startDate || query.endDate) {
      filter.eventDateTime = {};
      if (query.startDate) filter.eventDateTime.$gte = query.startDate;
      if (query.endDate) filter.eventDateTime.$lte = query.endDate;
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.ticketPrice = {};
      if (query.minPrice !== undefined) filter.ticketPrice.$gte = query.minPrice;
      if (query.maxPrice !== undefined) filter.ticketPrice.$lte = query.maxPrice;
    }

    const docs = await EventModel.find(filter).sort({ eventDateTime: 1 });
    return docs.map(mapEvent);
  }

  async update(id: string, input: UpdateEventInput): Promise<EventRecord | null> {
    const updatePayload: UpdateEventInput = { ...input };
    if (input.eventCode !== undefined) {
      updatePayload.eventCode = input.eventCode.toUpperCase().trim();
    }
    if (input.category !== undefined) {
      updatePayload.category = input.category.toLowerCase().trim();
    }

    const doc = await EventModel.findByIdAndUpdate(id, { $set: updatePayload }, { new: true, runValidators: true });
    return doc ? mapEvent(doc) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await EventModel.findByIdAndDelete(id);
    return result !== null;
  }

  async incrementSeats(id: string, seats: number): Promise<EventRecord | null> {
    const doc = await EventModel.findByIdAndUpdate(
      id,
      { $inc: { seatsAvailable: seats } },
      { new: true },
    );
    return doc ? mapEvent(doc) : null;
  }

  async reserveSeatsAtomically(id: string, tickets: number, now: Date): Promise<EventRecord | null> {
    // Conditional atomic update prevents race-condition overselling and past-event booking.
    const doc = await EventModel.findOneAndUpdate(
      {
        _id: id,
        seatsAvailable: { $gte: tickets },
        eventDateTime: { $gt: now },
      },
      { $inc: { seatsAvailable: -tickets } },
      { new: true },
    );
    return doc ? mapEvent(doc) : null;
  }
}
