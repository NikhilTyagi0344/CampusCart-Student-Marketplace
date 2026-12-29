import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ensureDefaultCategories } from '../controllers/categoryController.js';
import {
  clearTestDatabase,
  createCsrfAgent,
  setupTestEnv,
  teardownTestEnv,
} from './testApp.js';

let app;

beforeAll(async () => {
  app = await setupTestEnv();
});

beforeEach(async () => {
  await clearTestDatabase();
  await ensureDefaultCategories();
});

afterAll(async () => {
  await teardownTestEnv();
});

async function createUser(email, rollNumber, fullName) {
  const { agent, csrfToken } = await createCsrfAgent(app);
  const res = await agent
    .post('/api/auth/register')
    .set('X-XSRF-TOKEN', csrfToken)
    .send({
      fullName,
      email,
      rollNumber,
      branch: 'Computer Science & Engineering',
      academicYear: '2nd Year',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });
  return { agent, csrfToken, user: res.body.user };
}

describe('Orders, Atomic Stock Guard, and Price Negotiation API', () => {
  it('completes offer negotiation counterflow and enforces accepted price during checkout', async () => {
    const seller = await createUser('orderseller@campuscart.edu.in', '24CSE501', 'Seller One');
    const buyer = await createUser('orderbuyer@campuscart.edu.in', '24CSE502', 'Buyer One');
    const category = await Category.findOne({ slug: 'computer-accessories' });

    const prod = await Product.create({
      title: 'Keychron K2 V2 Mechanical Keyboard',
      description: 'Wireless mechanical keyboard with brown switches.',
      category: category._id,
      categoryName: category.name,
      seller: seller.user._id,
      originalPrice: 8999,
      sellingPrice: 5200,
      condition: 'Like New',
      isNegotiable: true,
      pickupLocation: 'Main Library Steps',
    });

    // Self-purchase must be blocked
    const selfOrder = await seller.agent
      .post('/api/orders')
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ productId: prod._id, pickupLocation: 'Main Library Steps' });
    expect(selfOrder.status).toBe(400);

    // Buyer proposes ₹4,200 -> Seller counters ₹4,600 -> Buyer accepts counteroffer
    const offerRes = await buyer.agent
      .post('/api/offers')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: prod._id, proposedPrice: 4200, message: 'Can pick up today!' });
    expect(offerRes.status).toBe(201);

    const counterRes = await seller.agent
      .patch(`/api/offers/${offerRes.body.offer._id}/respond`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ action: 'counter', counterPrice: 4600, message: 'Meet me at ₹4,600.' });
    expect(counterRes.status).toBe(200);
    expect(counterRes.body.offer.status).toBe('Countered');

    const acceptCounterRes = await buyer.agent
      .patch(`/api/offers/${offerRes.body.offer._id}/respond`)
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ action: 'accept_counter' });
    expect(acceptCounterRes.status).toBe(200);
    expect(acceptCounterRes.body.offer.status).toBe('Accepted');
    expect(acceptCounterRes.body.offer.acceptedPrice).toBe(4600);

    // Checkout automatically validates accepted offer price server-side
    const orderRes = await buyer.agent
      .post('/api/orders')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({
        productId: prod._id,
        pickupLocation: 'Main Library Steps',
        paymentMethod: 'Campus Pickup - UPI on Meet',
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.order.totalAmount).toBe(4600);

    // Product should now be reserved
    const reservedProd = await Product.findById(prod._id);
    expect(reservedProd.status).toBe('reserved');
    expect(reservedProd.stock).toBe(0);

    // Seller progresses order Pending -> Accepted -> Ready for Pickup -> Completed
    const acceptOrder = await seller.agent
      .patch(`/api/orders/${orderRes.body.order._id}/status`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ status: 'Accepted' });
    expect(acceptOrder.status).toBe(200);

    const readyOrder = await seller.agent
      .patch(`/api/orders/${orderRes.body.order._id}/status`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ status: 'Ready for Pickup' });
    expect(readyOrder.status).toBe(200);

    const completeOrder = await seller.agent
      .patch(`/api/orders/${orderRes.body.order._id}/status`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ status: 'Completed' });
    expect(completeOrder.status).toBe(200);

    const soldProd = await Product.findById(prod._id);
    expect(soldProd.status).toBe('sold');
  });

  it('prevents concurrent duplicate purchases of single-stock items and restores stock on cancel', async () => {
    const seller = await createUser('raceseller@campuscart.edu.in', '24CSE503', 'Race Seller');
    const buyerA = await createUser('buyerA@campuscart.edu.in', '24CSE504', 'Buyer A');
    const buyerB = await createUser('buyerB@campuscart.edu.in', '24CSE505', 'Buyer B');
    const outsider = await createUser('outsider@campuscart.edu.in', '24CSE506', 'Outsider');
    const category = await Category.findOne({ slug: 'bicycles' });

    const bike = await Product.create({
      title: 'Btwin Rockrider ST30 Bicycle',
      description: 'Single-stock commuter bike with lock.',
      category: category._id,
      categoryName: category.name,
      seller: seller.user._id,
      originalPrice: 12999,
      sellingPrice: 6800,
      condition: 'Like New',
      pickupLocation: 'Sports Complex Entrance',
    });

    // Fire two simultaneous checkout calls for the same single-stock bike
    const [resA, resB] = await Promise.all([
      buyerA.agent
        .post('/api/orders')
        .set('X-XSRF-TOKEN', buyerA.csrfToken)
        .send({ productId: bike._id, pickupLocation: 'Sports Complex Entrance' }),
      buyerB.agent
        .post('/api/orders')
        .set('X-XSRF-TOKEN', buyerB.csrfToken)
        .send({ productId: bike._id, pickupLocation: 'Sports Complex Entrance' }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winnerOrder = resA.status === 201 ? resA.body.order : resB.body.order;
    const winnerBuyer = resA.status === 201 ? buyerA : buyerB;

    // Unauthorized outsider cannot read or cancel the order
    const outsiderView = await outsider.agent.get(`/api/orders/${winnerOrder._id}`);
    expect(outsiderView.status).toBe(403);

    // Winner cancels -> product becomes available again with stock 1
    const cancelRes = await winnerBuyer.agent
      .patch(`/api/orders/${winnerOrder._id}/status`)
      .set('X-XSRF-TOKEN', winnerBuyer.csrfToken)
      .send({ status: 'Cancelled', cancellationReason: 'Changed plans' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.order.status).toBe('Cancelled');

    const restoredBike = await Product.findById(bike._id);
    expect(restoredBike.status).toBe('available');
    expect(restoredBike.stock).toBe(1);
  });
});
