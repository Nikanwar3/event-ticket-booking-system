import request from 'supertest';
import createApp from '../../src/app';
import { resetDb, disconnectDb } from '../helpers/db';
import { registerAndLogin, registerAdmin } from '../helpers/auth';
import { validEventPayload, futureDate, pastDate } from '../helpers/factories';

const app = createApp();

describe('Events API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  describe('POST /api/events', () => {
    it('rejects unauthenticated requests', async () => {
      const res = await request(app).post('/api/events').send(validEventPayload());
      expect(res.status).toBe(401);
    });

    it('rejects requests from a non-admin user', async () => {
      const { token } = await registerAndLogin(app);
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload());
      expect(res.status).toBe(403);
    });

    it('creates a new event as an admin', async () => {
      const { token } = await registerAdmin(app);
      const payload = validEventPayload({ eventCode: 'ROCK-2026' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'ROCK-2026',
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        ticketPrice: payload.ticketPrice,
        seatsAvailable: payload.seatsAvailable,
      });
    });

    it('rejects an event with a duplicate event code', async () => {
      const { token } = await registerAdmin(app);
      const payload = validEventPayload({ eventCode: 'DUPE-1' });

      await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(payload);
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ eventCode: 'DUPE-1' }));

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it('rejects an event with missing required fields', async () => {
      const { token } = await registerAdmin(app);
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Incomplete Event' });

      expect(res.status).toBe(400);
    });

    it('rejects an event with an invalid category', async () => {
      const { token } = await registerAdmin(app);
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ category: 'not-a-real-category' }));

      expect(res.status).toBe(400);
    });

    it('rejects an event with a negative ticket price or non-positive seats', async () => {
      const { token } = await registerAdmin(app);

      const resPrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ ticketPrice: -5 }));
      expect(resPrice.status).toBe(400);

      const resSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ seatsAvailable: 0 }));
      expect(resSeats.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('rejects unauthenticated requests', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('lists only upcoming events, not past ones', async () => {
      const { token } = await registerAdmin(app);
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ eventCode: 'UPCOMING-1', dateTime: futureDate(5) }));
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ eventCode: 'PAST-1', dateTime: pastDate(5) }));

      const { token: userToken } = await registerAndLogin(app);
      const res = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const codes = res.body.events.map((e: { eventCode: string }) => e.eventCode);
      expect(codes).toContain('UPCOMING-1');
      expect(codes).not.toContain('PAST-1');
    });
  });

  describe('GET /api/events/search', () => {
    let userToken: string;

    beforeEach(async () => {
      const { token: adminToken } = await registerAdmin(app);
      const create = (overrides: Record<string, unknown>) =>
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(validEventPayload(overrides));

      await create({
        eventCode: 'JAZZ-1',
        name: 'Jazz in the Park',
        venue: 'Central Park',
        category: 'concert',
        ticketPrice: 20,
        dateTime: futureDate(10),
      });
      await create({
        eventCode: 'TECH-CONF-1',
        name: 'Tech Conference 2026',
        venue: 'Convention Center',
        category: 'conference',
        ticketPrice: 199,
        dateTime: futureDate(40),
      });
      await create({
        eventCode: 'FOOTBALL-1',
        name: 'Championship Final',
        venue: 'National Stadium',
        category: 'sports',
        ticketPrice: 75,
        dateTime: futureDate(20),
      });

      ({ token: userToken } = await registerAndLogin(app));
    });

    it('searches by name (case-insensitive, partial match)', async () => {
      const res = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('JAZZ-1');
    });

    it('searches by venue', async () => {
      const res = await request(app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('FOOTBALL-1');
    });

    it('searches by category', async () => {
      const res = await request(app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('TECH-CONF-1');
    });

    it('searches by price range', async () => {
      const res = await request(app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('FOOTBALL-1');
    });

    it('searches by date range', async () => {
      const from = futureDate(15);
      const to = futureDate(25);
      const res = await request(app)
        .get(`/api/events/search?dateFrom=${from}&dateTo=${to}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('FOOTBALL-1');
    });

    it('combines multiple filters', async () => {
      const res = await request(app)
        .get('/api/events/search?category=concert&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('JAZZ-1');
    });

    it('returns an empty list when nothing matches', async () => {
      const res = await request(app)
        .get('/api/events/search?name=nonexistent')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.body.events).toHaveLength(0);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates an event as admin', async () => {
      const { token } = await registerAdmin(app);
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ eventCode: 'UPDATE-ME' }));
      const id = createRes.body.event.id;

      const res = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated Name', ticketPrice: 59.99 });

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe('Updated Name');
      expect(res.body.event.ticketPrice).toBe(59.99);
    });

    it('rejects update from a non-admin user', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ eventCode: 'PROTECTED-1' }));
      const id = createRes.body.event.id;

      const { token: userToken } = await registerAndLogin(app);
      const res = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });

      expect(res.status).toBe(403);
    });

    it('rejects updating to an event code already used by another event', async () => {
      const { token } = await registerAdmin(app);
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ eventCode: 'TAKEN-1' }));
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ eventCode: 'FREE-1' }));
      const id = createRes.body.event.id;

      const res = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ eventCode: 'TAKEN-1' });

      expect(res.status).toBe(409);
    });

    it('returns 404 for a non-existent event', async () => {
      const { token } = await registerAdmin(app);
      const res = await request(app)
        .put('/api/events/does-not-exist')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Nope' });
      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event as admin', async () => {
      const { token } = await registerAdmin(app);
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload({ eventCode: 'DELETE-ME' }));
      const id = createRes.body.event.id;

      const res = await request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(204);

      const getRes = await request(app)
        .get('/api/events/search?name=Rock')
        .set('Authorization', `Bearer ${token}`);
      expect(getRes.body.events.find((e: { id: string }) => e.id === id)).toBeUndefined();
    });

    it('rejects deletion from a non-admin user', async () => {
      const { token: adminToken } = await registerAdmin(app);
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ eventCode: 'PROTECTED-2' }));
      const id = createRes.body.event.id;

      const { token: userToken } = await registerAndLogin(app);
      const res = await request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
    });
  });
});
