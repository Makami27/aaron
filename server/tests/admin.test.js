// The admin: sign-in, stock changes and the order of order steps.
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { app } from '../src/app.js';
import * as helpers from './helpers.js';

const { checkoutBody, createProduct, emptyDatabase, paidEvent, postCheckout, postWebhook } =
  helpers;
const { readStock } = helpers;

async function signedInAgent() {
  const agent = request.agent(app);
  await agent.post('/api/admin/login').send({ password: process.env.ADMIN_PASSWORD }).expect(204);
  return agent;
}

describe('admin sign-in', () => {
  beforeEach(emptyDatabase);

  test('everything is closed without a session', async () => {
    await request(app).get('/api/admin/orders').expect(401);
    await request(app).post('/api/admin/products/1/stock').send({ change: 5 }).expect(401);
  });

  test('a wrong password is refused', async () => {
    await request(app).post('/api/admin/login').send({ password: 'guess' }).expect(401);
  });

  test('signing out ends the session', async () => {
    const agent = await signedInAgent();
    await agent.get('/api/admin/orders').expect(200);
    await agent.post('/api/admin/logout').expect(204);
    await agent.get('/api/admin/orders').expect(401);
  });
});

describe('admin work', () => {
  let agent;
  let watch;

  beforeEach(async () => {
    await emptyDatabase();
    agent = await signedInAgent();
    watch = await createProduct({ stock: 2 });
  });

  const changeStock = (change) =>
    agent.post(`/api/admin/products/${watch.id}/stock`).send({ change });

  async function paidOrderId() {
    const { body } = await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
    await postWebhook(paidEvent({ reference: body.reference, amount: watch.priceKobo }));
    const { body: list } = await agent.get('/api/admin/orders');
    return list.orders[0].id;
  }

  const advance = (id, to) => agent.post(`/api/admin/orders/${id}/advance`).send({ to });

  test('adds and edits a watch', async () => {
    const { id, ...fields } = watch;
    const created = await agent.post('/api/admin/products').send({ ...fields, slug: 'second' });
    expect(created.status).toBe(201);
    const { stock, ...editable } = fields;
    const path = `/api/admin/products/${created.body.product.id}`;
    const edited = await agent.put(path).send({ ...editable, slug: 'second', name: 'Renamed' });
    expect(edited.body.product.name).toBe('Renamed');
    await agent
      .post('/api/admin/products')
      .send({ ...fields, slug: 'second' })
      .expect(409);
  });

  test('a hidden watch leaves the shop and can not be bought', async () => {
    const { id, stock, ...fields } = watch;
    await agent
      .put(`/api/admin/products/${id}`)
      .send({ ...fields, isActive: false })
      .expect(200);
    await request(app).get(`/api/products/${watch.slug}`).expect(404);
    const response = await postCheckout(checkoutBody([{ productId: id, quantity: 1 }]));
    expect(response.body.error.code).toBe('SOLD_OUT');
  });

  test('stock changes at the same time all count', async () => {
    await helpers.warmUpPool();
    await Promise.all([changeStock(1), changeStock(1), changeStock(1)]);
    expect(await readStock(watch.id)).toBe(5);
  });

  test('units that are being paid for can not be removed', async () => {
    await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
    await changeStock(-2).expect(409);
    await changeStock(-1).expect(200);
    expect(await readStock(watch.id)).toBe(1);
  });

  test('a paid order moves forward one step at a time', async () => {
    const id = await paidOrderId();
    await advance(id, 'shipped').expect(409);
    await advance(id, 'packed').expect(200);
    await advance(id, 'packed').expect(409);
    await advance(id, 'shipped').expect(200);
    await advance(id, 'delivered').expect(200);
  });

  test('an unpaid order can not be packed, and nobody can mark an order paid by hand', async () => {
    await postCheckout(checkoutBody([{ productId: watch.id, quantity: 1 }]));
    const { body } = await agent.get('/api/admin/orders');
    await advance(body.orders[0].id, 'packed').expect(409);
    await advance(body.orders[0].id, 'paid').expect(400);
  });
});
