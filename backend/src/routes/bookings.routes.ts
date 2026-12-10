import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { myBookingsHandler, cancelBookingHandler } from '../controllers/bookings.controller';

const router = Router();

router.use(requireAuth);

router.get('/me', myBookingsHandler);
router.post('/:id/cancel', cancelBookingHandler);

export default router;
