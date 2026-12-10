import prisma from '../db/client';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors';

export const bookTickets = async (eventId: string, userId: string, tickets: unknown) => {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new ValidationError('tickets must be a whole number of at least 1');
  }

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  if (event.dateTime.getTime() <= Date.now()) {
    throw new ValidationError('Cannot book tickets for an event in the past');
  }

  if (tickets > event.seatsAvailable) {
    throw new ValidationError('Not enough seats available for this event');
  }

  const totalPrice = event.ticketPrice * tickets;

  const [, booking] = await prisma.$transaction([
    prisma.event.update({
      where: { id: eventId },
      data: { seatsAvailable: event.seatsAvailable - tickets },
    }),
    prisma.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice,
        status: 'CONFIRMED',
      },
    }),
  ]);

  return booking;
};

export const myBookings = async (userId: string) => {
  return prisma.booking.findMany({
    where: { userId },
    orderBy: { bookedAt: 'desc' },
    include: { event: true },
  });
};

export const cancelBooking = async (bookingId: string, userId: string) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { event: true },
  });

  if (!booking) {
    throw new NotFoundError('Booking not found');
  }

  if (booking.userId !== userId) {
    throw new ForbiddenError('You can only cancel your own bookings');
  }

  if (booking.status === 'CANCELLED') {
    throw new ValidationError('This booking has already been cancelled');
  }

  if (booking.event.dateTime.getTime() <= Date.now()) {
    throw new ValidationError('Cannot cancel a booking after the event has started');
  }

  const [, updatedBooking] = await prisma.$transaction([
    prisma.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: booking.event.seatsAvailable + booking.tickets },
    }),
    prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    }),
  ]);

  return updatedBooking;
};
