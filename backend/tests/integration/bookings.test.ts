import request from 'supertest';
import createApp from '../../src/app';
import { resetDb, disconnectDb } from '../helpers/db';
import { registerAndLogin, registerAdmin } from '../helpers/auth';
import { validEventPayload, pastDate } from '../helpers/factories';

const app = createApp();

const createEventAs = async (adminToken: string, overrides: Record<string, unknown> = {}) => {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(validEventPayload(overrides));
  return res.body.event;
};

describe('Bookings API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  describe('POST /api/events/:id/book', () => {
    it('rejects unauthenticated requests', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken);

      const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 2 });
      expect(res.status).toBe(401);
    });

    it('books tickets and decreases seats available', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 100, ticketPrice: 25 });
      const { token: userToken } = await registerAndLogin(app);

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        tickets: 3,
        totalPrice: 75,
        status: 'CONFIRMED',
      });
      expect(res.body.booking.bookedAt).toBeDefined();

      const search = await request(app)
        .get('/api/events/search?name=Rock')
        .set('Authorization', `Bearer ${userToken}`);
      const updated = search.body.events.find((e: { id: string }) => e.id === event.id);
      expect(updated.seatsAvailable).toBe(97);
    });

    it('rejects booking 0 tickets', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 10 });
      const { token: userToken } = await registerAndLogin(app);

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 0 });

      expect(res.status).toBe(400);
    });

    it('rejects booking a non-integer number of tickets', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 10 });
      const { token: userToken } = await registerAndLogin(app);

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1.5 });

      expect(res.status).toBe(400);
    });

    it('rejects booking more tickets than seats available, leaving seats unchanged', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 5 });
      const { token: userToken } = await registerAndLogin(app);

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 6 });

      expect(res.status).toBe(400);

      const search = await request(app)
        .get('/api/events/search?name=Rock')
        .set('Authorization', `Bearer ${userToken}`);
      const updated = search.body.events.find((e: { id: string }) => e.id === event.id);
      expect(updated.seatsAvailable).toBe(5);
    });

    it('rejects booking a past event', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { dateTime: pastDate(2), seatsAvailable: 50 });
      const { token: userToken } = await registerAndLogin(app);

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past/i);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const { token: userToken } = await registerAndLogin(app);
      const res = await request(app)
        .post('/api/events/does-not-exist/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows an admin to add seats', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it('rejects add-seats from a non-admin user', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 10 });
      const { token: userToken } = await registerAndLogin(app);

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(403);
    });

    it('rejects a non-positive seats value', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('rejects unauthenticated requests', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it("returns only the logged-in user's bookings", async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 100 });

      const { token: userAToken } = await registerAndLogin(app, { email: 'a@example.com' });
      const { token: userBToken } = await registerAndLogin(app, { email: 'b@example.com' });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });
      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ tickets: 3 });

      const res = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0].tickets).toBe(2);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking and returns tickets to seats available', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 100 });
      const { token: userToken } = await registerAndLogin(app);

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.booking.status).toBe('CANCELLED');

      const search = await request(app)
        .get('/api/events/search?name=Rock')
        .set('Authorization', `Bearer ${userToken}`);
      const updated = search.body.events.find((e: { id: string }) => e.id === event.id);
      expect(updated.seatsAvailable).toBe(100);
    });

    it('rejects cancelling a booking that is not the caller\'s own', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 100 });
      const { token: ownerToken } = await registerAndLogin(app, { email: 'owner@example.com' });
      const { token: otherToken } = await registerAndLogin(app, { email: 'other@example.com' });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ tickets: 1 });
      const bookingId = bookRes.body.booking.id;

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(res.status).toBe(403);
    });

    it('rejects cancelling the same booking twice', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 100 });
      const { token: userToken } = await registerAndLogin(app);

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      const bookingId = bookRes.body.booking.id;

      await request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${userToken}`);
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });

    it('rejects cancelling a booking for an event that has already started', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const event = await createEventAs(adminToken, { seatsAvailable: 100 });
      const { token: userToken } = await registerAndLogin(app);

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      const bookingId = bookRes.body.booking.id;

      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastDate(1) });

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });

    it('returns 404 when cancelling a non-existent booking', async () => {
      const { token: userToken } = await registerAndLogin(app);
      const res = await request(app)
        .post('/api/bookings/does-not-exist/cancel')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(404);
    });
  });
});
