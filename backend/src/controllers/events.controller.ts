import { Request, Response, NextFunction } from 'express';
import * as eventsService from '../services/events.service';

export const createEventHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const event = await eventsService.createEvent(req.body);
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
};

export const listEventsHandler = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const events = await eventsService.listUpcomingEvents();
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
};

export const searchEventsHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const events = await eventsService.searchEvents(req.query as Record<string, string>);
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
};

export const updateEventHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const event = await eventsService.updateEvent(req.params.id, req.body);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
};

export const deleteEventHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await eventsService.deleteEvent(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
