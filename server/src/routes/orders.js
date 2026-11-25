// HTTP for the buyer's order page. It only reads. Nothing here can mark an order as paid.
import { Router } from 'express';
import { getOrderForBuyer } from '../services/orders.js';

export const ordersRouter = Router();

ordersRouter.get('/:reference', async (req, res) => {
  res.json({ order: await getOrderForBuyer(req.params.reference) });
});
