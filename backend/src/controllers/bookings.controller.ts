import { Request, Response, NextFunction } from 'express';
import * as bookingsService from '../services/bookings.service';
import * as eventsService from '../services/events.service';

export const bookTicketsHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const booking = await bookingsService.bookTickets(req.params.id, req.user!.userId, req.body.tickets);
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
};

export const addSeatsHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const event = await eventsService.addSeats(req.params.id, req.body.seats);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
};

export const myBookingsHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bookings = await bookingsService.myBookings(req.user!.userId);
    res.status(200).json({ bookings });
  } catch (err) {
    next(err);
  }
};

export const cancelBookingHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const booking = await bookingsService.cancelBooking(req.params.id, req.user!.userId);
    res.status(200).json({ booking });
  } catch (err) {
    next(err);
  }
};
