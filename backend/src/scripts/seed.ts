import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { EventModel } from '../models/EventModel.js';
import { UserModel } from '../models/UserModel.js';

async function seed(): Promise<void> {
  await connectDatabase(env.mongodbUri);

  const adminEmail = 'admin@eventpulse.dev';
  const userEmail = 'user@eventpulse.dev';

  const existingAdmin = await UserModel.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await UserModel.create({
      name: 'EventPulse Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash('Admin@123', 10),
      role: 'admin',
    });
  }

  const existingUser = await UserModel.findOne({ email: userEmail });
  if (!existingUser) {
    await UserModel.create({
      name: 'Demo Attendee',
      email: userEmail,
      passwordHash: await bcrypt.hash('User@123', 10),
      role: 'user',
    });
  }

  const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      eventCode: 'CONC-2026-01',
      name: 'Midnight Synthwave Live',
      venue: 'Aurora Amphitheatre, Bengaluru',
      category: 'concert',
      eventDateTime: daysFromNow(7),
      ticketPrice: 1499,
      seatsAvailable: 85,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Full-Stack Craft & AI Summit',
      venue: 'Convention Center, Ahmedabad',
      category: 'conference',
      eventDateTime: daysFromNow(14),
      ticketPrice: 2499,
      seatsAvailable: 40,
    },
    {
      eventCode: 'SPRT-2026-03',
      name: 'Premier League T20 Finals',
      venue: 'Narendra Modi Stadium',
      category: 'sports',
      eventDateTime: daysFromNow(21),
      ticketPrice: 1800,
      seatsAvailable: 0, // Sold-out demo event
    },
    {
      eventCode: 'THTR-2026-04',
      name: 'The Glass Menagerie',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      eventDateTime: daysFromNow(10),
      ticketPrice: 750,
      seatsAvailable: 28,
    },
    {
      eventCode: 'CONC-2026-05',
      name: 'Acoustic Unplugged Evening',
      venue: 'Blue Note Lounge, Pune',
      category: 'concert',
      eventDateTime: daysFromNow(4),
      ticketPrice: 999,
      seatsAvailable: 12,
    },
    {
      eventCode: 'PAST-2026-00',
      name: 'Autumn Jazz Retrospective',
      venue: 'Heritage Hall',
      category: 'concert',
      eventDateTime: daysFromNow(-3), // Past event demo
      ticketPrice: 600,
      seatsAvailable: 15,
    },
  ];

  for (const evt of sampleEvents) {
    await EventModel.updateOne(
      { eventCode: evt.eventCode },
      { $setOnInsert: evt },
      { upsert: true },
    );
  }

  console.log('Seed completed successfully.');
  console.log('Demo Admin -> admin@eventpulse.dev / Admin@123');
  console.log('Demo User  -> user@eventpulse.dev / User@123');

  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
