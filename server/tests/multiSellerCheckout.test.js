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

async function registerStudent(email, rollNumber, fullName) {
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

describe('Multi-Seller Cart Checkout & Compensating Rollback', () => {
  it('splits multi-seller cart into distinct per-seller pickup orders and rolls back all if one item is gone', async () => {
    const seller1 = await registerStudent('ms1@campuscart.edu.in', '24CSE911', 'Seller One');
    const seller2 = await registerStudent('ms2@campuscart.edu.in', '24CSE912', 'Seller Two');
    const buyer = await registerStudent('msbuyer@campuscart.edu.in', '24CSE913', 'Cart Buyer');
    const competitor = await registerStudent('mscomp@campuscart.edu.in', '24CSE914', 'Competitor');

    const cat = await Category.findOne({ slug: 'stationery' });
    const [p1, p2] = await Product.create([
      {
        title: 'Wildcraft Campus Backpack',
        description: 'Clean padded laptop backpack.',
        category: cat._id,
        categoryName: cat.name,
        seller: seller1.user._id,
        originalPrice: 2000,
        sellingPrice: 800,
        condition: 'Like New',
        pickupLocation: 'Main Library Steps',
      },
      {
        title: 'Omega Mini Drafter Kit',
        description: 'Stainless engineering drawing drafter.',
        category: cat._id,
        categoryName: cat.name,
        seller: seller2.user._id,
        originalPrice: 900,
        sellingPrice: 400,
        condition: 'Good',
        pickupLocation: 'Engineering Workshop Plaza',
      },
    ]);

    // Buyer adds items from both sellers to cart
    await buyer.agent
      .post('/api/cart/items')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: p1._id });
    await buyer.agent
      .post('/api/cart/items')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: p2._id });

    // Competitor snatches p2 directly while it sits in buyer's cart -> buyer checkout must fail 409 AND roll back p1!
    const snatch = await competitor.agent
      .post('/api/orders')
      .set('X-XSRF-TOKEN', competitor.csrfToken)
      .send({ productId: p2._id, pickupLocation: 'Engineering Workshop Plaza' });
    expect(snatch.status).toBe(201);

    const conflictCheckout = await buyer.agent
      .post('/api/orders')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ fromCart: true, pickupLocation: 'Main Library Steps' });
    expect(conflictCheckout.status).toBe(409);

    // Verify p1 was NOT left stuck in reserved state after rollback
    const p1AfterRollback = await Product.findById(p1._id);
    expect(p1AfterRollback.status).toBe('available');
    expect(p1AfterRollback.stock).toBe(1);

    // Now competitor cancels p2, freeing it again; buyer checks out both -> creates 2 separate per-seller orders
    await competitor.agent
      .patch(`/api/orders/${snatch.body.order._id}/status`)
      .set('X-XSRF-TOKEN', competitor.csrfToken)
      .send({ status: 'Cancelled' });

    const multiCheckout = await buyer.agent
      .post('/api/orders')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ fromCart: true, pickupLocation: 'Main Library Steps' });
    expect(multiCheckout.status).toBe(201);
    expect(multiCheckout.body.orders.length).toBe(2);
  });
});
