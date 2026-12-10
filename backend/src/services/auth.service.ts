import bcrypt from 'bcryptjs';
import prisma from '../db/client';
import { signToken } from '../utils/jwt';
import { ConflictError, UnauthorizedError, ValidationError } from '../utils/errors';
import { ROLES, Role } from '../utils/constants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export interface RegisterInput {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
}

export interface LoginInput {
  email?: string;
  password?: string;
}

const sanitizeUser = <T extends { passwordHash: string }>(user: T) => {
  const { passwordHash, ...rest } = user;
  return rest;
};

export const register = async (input: RegisterInput) => {
  const { name, email, password } = input;

  if (!name || !email || !password) {
    throw new ValidationError('name, email and password are required');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new ValidationError('A valid email address is required');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
  }

  const role: Role = input.role === 'ADMIN' ? 'ADMIN' : 'USER';
  if (!ROLES.includes(role)) {
    throw new ValidationError('Invalid role');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ConflictError('A user with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role },
  });

  const token = signToken({ userId: user.id, role: user.role });
  return { user: sanitizeUser(user), token };
};

export const login = async (input: LoginInput) => {
  const { email, password } = input;
  if (!email || !password) {
    throw new ValidationError('email and password are required');
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const token = signToken({ userId: user.id, role: user.role });
  return { user: sanitizeUser(user), token };
};
