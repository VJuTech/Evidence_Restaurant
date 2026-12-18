import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { create, quote } from './checkout.controller.js';

// Checkout quote and order creation routes.
const router = Router();
router.post('/checkout/quote', authenticate, quote);
router.post('/orders', authenticate, create);
export default router;
