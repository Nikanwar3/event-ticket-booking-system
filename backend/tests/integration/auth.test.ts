import request from 'supertest';
import createApp from '../../src/app';
import { resetDb, disconnectDb } from '../helpers/db';

const app = createApp();

describe('Auth API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with valid details', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'supersecret123',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.token).toEqual(expect.any(String));
    });

    it('rejects registration with a duplicate email', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'supersecret123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Jane Imposter',
        email: 'jane@example.com',
        password: 'anotherpassword',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/email/i);
    });

    it('rejects registration with missing fields', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'incomplete@example.com',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('rejects registration with an invalid email format', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Bad Email',
        email: 'not-an-email',
        password: 'supersecret123',
      });

      expect(res.status).toBe(400);
    });

    it('rejects registration with a password shorter than 8 characters', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Short Pw',
        email: 'shortpw@example.com',
        password: '123',
      });

      expect(res.status).toBe(400);
    });

    it('never stores the plaintext password', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'supersecret123',
      });

      const prisma = (await import('../../src/db/client')).default;
      const user = await prisma.user.findUnique({ where: { email: 'jane@example.com' } });
      expect(user?.passwordHash).toBeDefined();
      expect(user?.passwordHash).not.toBe('supersecret123');
    });

    it('allows registering an admin user via an explicit role field', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'supersecret123',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('ADMIN');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'supersecret123',
      });
    });

    it('logs in with correct credentials and returns a token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'supersecret123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe('jane@example.com');
    });

    it('rejects login with an incorrect password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'wrongpassword',
      });

      expect(res.status).toBe(401);
    });

    it('rejects login for a non-existent email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'ghost@example.com',
        password: 'supersecret123',
      });

      expect(res.status).toBe(401);
    });
  });
});
