import prisma from '../db/client';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors';
import { EVENT_CATEGORIES } from '../utils/constants';

export interface EventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}

const validateEventFields = (input: EventInput, { partial }: { partial: boolean }) => {
  const required: (keyof EventInput)[] = [
    'eventCode',
    'name',
    'venue',
    'category',
    'dateTime',
    'ticketPrice',
    'seatsAvailable',
  ];

  if (!partial) {
    for (const field of required) {
      if (input[field] === undefined || input[field] === null || input[field] === '') {
        throw new ValidationError(`${field} is required`);
      }
    }
  }

  if (input.category !== undefined && !EVENT_CATEGORIES.includes(input.category as never)) {
    throw new ValidationError(`category must be one of: ${EVENT_CATEGORIES.join(', ')}`);
  }

  if (input.ticketPrice !== undefined) {
    if (typeof input.ticketPrice !== 'number' || Number.isNaN(input.ticketPrice) || input.ticketPrice < 0) {
      throw new ValidationError('ticketPrice must be a non-negative number');
    }
  }

  if (input.seatsAvailable !== undefined) {
    if (
      typeof input.seatsAvailable !== 'number' ||
      !Number.isInteger(input.seatsAvailable) ||
      input.seatsAvailable < 1
    ) {
      throw new ValidationError('seatsAvailable must be a whole number of at least 1');
    }
  }

  if (input.dateTime !== undefined && Number.isNaN(Date.parse(input.dateTime))) {
    throw new ValidationError('dateTime must be a valid date');
  }
};

const ensureEventCodeIsFree = async (eventCode: string, excludeId?: string) => {
  const existing = await prisma.event.findUnique({ where: { eventCode } });
  if (existing && existing.id !== excludeId) {
    throw new ConflictError('An event with this event code already exists');
  }
};

export const createEvent = async (input: EventInput) => {
  validateEventFields(input, { partial: false });
  await ensureEventCodeIsFree(input.eventCode as string);

  const event = await prisma.event.create({
    data: {
      eventCode: input.eventCode as string,
      name: input.name as string,
      venue: input.venue as string,
      category: input.category as string,
      dateTime: new Date(input.dateTime as string),
      ticketPrice: input.ticketPrice as number,
      seatsAvailable: input.seatsAvailable as number,
    },
  });

  return event;
};

export const listUpcomingEvents = async () => {
  return prisma.event.findMany({
    where: { dateTime: { gte: new Date() } },
    orderBy: { dateTime: 'asc' },
  });
};

export const searchEvents = async (filters: SearchFilters) => {
  const where: Record<string, unknown> = {};

  if (filters.name) {
    where.name = { contains: filters.name };
  }
  if (filters.venue) {
    where.venue = { contains: filters.venue };
  }
  if (filters.category) {
    where.category = filters.category;
  }
  if (filters.dateFrom || filters.dateTo) {
    where.dateTime = {
      ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
      ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
    };
  }
  if (filters.minPrice || filters.maxPrice) {
    where.ticketPrice = {
      ...(filters.minPrice ? { gte: Number(filters.minPrice) } : {}),
      ...(filters.maxPrice ? { lte: Number(filters.maxPrice) } : {}),
    };
  }

  return prisma.event.findMany({ where, orderBy: { dateTime: 'asc' } });
};

export const getEventById = async (id: string) => {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  return event;
};

export const updateEvent = async (id: string, input: EventInput) => {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  validateEventFields(input, { partial: true });

  if (input.eventCode && input.eventCode !== existing.eventCode) {
    await ensureEventCodeIsFree(input.eventCode, id);
  }

  const event = await prisma.event.update({
    where: { id },
    data: {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.dateTime !== undefined ? { dateTime: new Date(input.dateTime) } : {}),
      ...(input.ticketPrice !== undefined ? { ticketPrice: input.ticketPrice } : {}),
      ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
    },
  });

  return event;
};

export const deleteEvent = async (id: string) => {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }
  await prisma.event.delete({ where: { id } });
};

export const addSeats = async (id: string, seatsToAdd: number) => {
  if (typeof seatsToAdd !== 'number' || !Number.isInteger(seatsToAdd) || seatsToAdd < 1) {
    throw new ValidationError('seats must be a whole number of at least 1');
  }

  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  return prisma.event.update({
    where: { id },
    data: { seatsAvailable: existing.seatsAvailable + seatsToAdd },
  });
};
