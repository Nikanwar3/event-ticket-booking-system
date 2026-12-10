import request from 'supertest';
import { Application } from 'express';

export const registerAndLogin = async (
  app: Application,
  overrides: Partial<{ name: string; email: string; password: string; role: string }> = {}
) => {
  const payload = {
    name: 'Test User',
    email: `user-${Math.random().toString(36).slice(2)}@example.com`,
    password: 'supersecret123',
    ...overrides,
  };

  const res = await request(app).post('/api/auth/register').send(payload);
  return { token: res.body.token as string, user: res.body.user };
};

export const registerAdmin = async (app: Application, overrides = {}) =>
  registerAndLogin(app, { role: 'ADMIN', ...overrides });
