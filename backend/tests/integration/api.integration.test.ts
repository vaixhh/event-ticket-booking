import dotenv from 'dotenv';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { BookingModel } from '../../src/models/BookingModel.js';
import { EventModel } from '../../src/models/EventModel.js';
import { UserModel } from '../../src/models/UserModel.js';

dotenv.config();

const testDbUri = process.env.MONGODB_TEST_URI;
const describeWithMongo = testDbUri ? describe : describe.skip;

describeWithMongo('Event Ticket Booking API (MongoDB Integration)', () => {
  const app = createApp();
  let adminToken = '';
  let userToken = '';
  let otherUserToken = '';

  const futureIso = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
  const pastIso = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeAll(async () => {
    await connectDatabase(testDbUri!);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  beforeEach(async () => {
    await Promise.all([
      BookingModel.deleteMany({}),
      EventModel.deleteMany({}),
      UserModel.deleteMany({}),
    ]);

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@test.dev',
      password: 'Password123!',
    });
    await UserModel.findByIdAndUpdate(adminRes.body.user.id, { role: 'admin' });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.dev',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@test.dev',
      password: 'Password123!',
    });
    userToken = userRes.body.token;

    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Other User',
      email: 'other@test.dev',
      password: 'Password123!',
    });
    otherUserToken = otherRes.body.token;
  });

  it('enforces RBAC on admin event endpoints and unique eventCode', async () => {
    const forbiddenRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'CONC-100',
        name: 'Forbidden Event',
        venue: 'Hall',
        category: 'concert',
        eventDateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 100,
      });
    expect(forbiddenRes.status).toBe(403);

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CONC-100',
        name: 'Rock Arena',
        venue: 'City Dome',
        category: 'concert',
        eventDateTime: futureIso(5),
        ticketPrice: 75,
        seatsAvailable: 20,
      });
    expect(createRes.status).toBe(201);

    const duplicateRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'conc-100',
        name: 'Duplicate Code',
        venue: 'Other Hall',
        category: 'concert',
        eventDateTime: futureIso(6),
        ticketPrice: 60,
        seatsAvailable: 10,
      });
    expect(duplicateRes.status).toBe(409);
  });

  it('supports end-to-end search, booking, seat decrement, and cancellation', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CONF-2026',
        name: 'Cloud Engineering Summit',
        venue: 'Tech Center',
        category: 'conference',
        eventDateTime: futureIso(7),
        ticketPrice: 120,
        seatsAvailable: 10,
      });
    const eventId = created.body.event.id;

    // Past event should not appear in upcoming list and cannot be booked
    const pastEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-99',
        name: 'Past Expo',
        venue: 'Old Venue',
        category: 'conference',
        eventDateTime: pastIso(2),
        ticketPrice: 40,
        seatsAvailable: 10,
      });
    const pastId = pastEventRes.body.event.id;

    const upcomingRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body.events).toHaveLength(1);
    expect(upcomingRes.body.events[0].eventCode).toBe('CONF-2026');

    const searchRes = await request(app)
      .get('/api/events/search?category=conference&minPrice=100&maxPrice=150')
      .set('Authorization', `Bearer ${userToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.events).toHaveLength(1);

    // Past event booking rejected
    const pastBookRes = await request(app)
      .post(`/api/events/${pastId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(pastBookRes.status).toBe(400);

    // Book 3 tickets
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking.totalPrice).toBe(360);
    const bookingId = bookRes.body.booking.id;

    // Other user cannot cancel
    const otherCancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(otherCancelRes.status).toBe(403);

    // Owner cancels and seats are restored
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    // Cannot cancel twice
    const doubleCancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(doubleCancelRes.status).toBe(409);

    // Admin adds seats
    const addSeatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.event.seatsAvailable).toBe(60);
  });
});
