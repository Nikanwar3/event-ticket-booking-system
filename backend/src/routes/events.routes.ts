import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import {
  createEventHandler,
  listEventsHandler,
  searchEventsHandler,
  updateEventHandler,
  deleteEventHandler,
} from '../controllers/events.controller';
import { bookTicketsHandler, addSeatsHandler } from '../controllers/bookings.controller';

const router = Router();

router.use(requireAuth);

router.get('/search', searchEventsHandler);
router.get('/', listEventsHandler);
router.post('/', requireAdmin, createEventHandler);
router.put('/:id', requireAdmin, updateEventHandler);
router.delete('/:id', requireAdmin, deleteEventHandler);
router.post('/:id/book', bookTicketsHandler);
router.post('/:id/add-seats', requireAdmin, addSeatsHandler);

export default router;
