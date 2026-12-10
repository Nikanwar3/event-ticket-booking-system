import prisma from '../db/client';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors';
import { EVENT_CATEGORIES, EventCategory } from '../utils/constants';

const isEventCategory = (value: string): value is EventCategory =>
  (EVENT_CATEGORIES as readonly string[]).includes(value);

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

  if (input.category !== undefined && !isEventCategory(input.category)) {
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

// Maps only the fields present on `input` to Prisma column values, so the
// same helper works for a partial update payload without repeating a
// per-field ternary for each of the seven event columns.
const pickDefinedEventFields = (input: EventInput): Partial<Record<keyof EventInput, unknown>> => {
  const data: Partial<Record<keyof EventInput, unknown>> = {};
  if (input.eventCode !== undefined) data.eventCode = input.eventCode;
  if (input.name !== undefined) data.name = input.name;
  if (input.venue !== undefined) data.venue = input.venue;
  if (input.category !== undefined) data.category = input.category;
  if (input.dateTime !== undefined) data.dateTime = new Date(input.dateTime);
  if (input.ticketPrice !== undefined) data.ticketPrice = input.ticketPrice;
  if (input.seatsAvailable !== undefined) data.seatsAvailable = input.seatsAvailable;
  return data;
};

export const createEvent = async (input: EventInput) => {
  validateEventFields(input, { partial: false });
  await ensureEventCodeIsFree(input.eventCode as string);

  return prisma.event.create({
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
};

export const listUpcomingEvents = async () => {
  return prisma.event.findMany({
    where: { dateTime: { gte: new Date() } },
    orderBy: { dateTime: 'asc' },
  });
};

// Builds a Prisma { gte, lte } range filter from optional bounds, or
// undefined if neither bound was supplied.
const buildRange = <T>(from: T | undefined, to: T | undefined): { gte?: T; lte?: T } | undefined => {
  if (from === undefined && to === undefined) return undefined;
  return {
    ...(from !== undefined ? { gte: from } : {}),
    ...(to !== undefined ? { lte: to } : {}),
  };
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

  const dateRange = buildRange(
    filters.dateFrom ? new Date(filters.dateFrom) : undefined,
    filters.dateTo ? new Date(filters.dateTo) : undefined
  );
  if (dateRange) where.dateTime = dateRange;

  const priceRange = buildRange(
    filters.minPrice ? Number(filters.minPrice) : undefined,
    filters.maxPrice ? Number(filters.maxPrice) : undefined
  );
  if (priceRange) where.ticketPrice = priceRange;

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

  return prisma.event.update({
    where: { id },
    data: pickDefinedEventFields(input) as never,
  });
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
