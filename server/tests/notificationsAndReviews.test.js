import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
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

describe('Review Edit/Delete Rating Sync & Notification Deletion', () => {
  it('recalculates seller rating on edit and delete and deletes notifications cleanly', async () => {
    const seller = await createCsrfAgent(app);
    const regS = await seller.agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({
        fullName: 'Rated Seller',
        email: 'ratedseller@campuscart.edu.in',
        rollNumber: '24CSE931',
        branch: 'Computer Science & Engineering',
        academicYear: '3rd Year',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });

    const buyer = await createCsrfAgent(app);
    await buyer.agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({
        fullName: 'Reviewer Buyer',
        email: 'revbuyer@campuscart.edu.in',
        rollNumber: '24CSE932',
        branch: 'Computer Science & Engineering',
        academicYear: '2nd Year',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });

    const cat = await Category.findOne({ slug: 'academic-books' });
    const prod = await Product.create({
      title: 'Operating System Concepts 10th Ed',
      description: 'Clean textbook for OS theory.',
      category: cat._id,
      categoryName: cat.name,
      seller: regS.body.user._id,
      originalPrice: 1200,
      sellingPrice: 550,
      condition: 'Like New',
      pickupLocation: 'Main Library Steps',
    });

    const ord = await buyer.agent
      .post('/api/orders')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: prod._id, pickupLocation: 'Main Library Steps' });
    const ordId = ord.body.order._id;

    await seller.agent
      .patch(`/api/orders/${ordId}/status`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ status: 'Accepted' });
    await seller.agent
      .patch(`/api/orders/${ordId}/status`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ status: 'Completed' });

    // Buyer deletes one notification
    const notifs = await buyer.agent.get('/api/notifications');
    expect(notifs.body.notifications.length).toBeGreaterThanOrEqual(1);
    const firstNotifId = notifs.body.notifications[0]._id;
    const delNotif = await buyer.agent
      .delete(`/api/notifications/${firstNotifId}`)
      .set('X-XSRF-TOKEN', buyer.csrfToken);
    expect(delNotif.status).toBe(200);
    expect(await Notification.findById(firstNotifId)).toBeNull();

    // Buyer posts 3-star review -> edits to 5 stars -> deletes review
    const rev = await buyer.agent
      .post('/api/reviews')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({
        orderId: ordId,
        productId: prod._id,
        rating: 3,
        comment: 'Decent book condition.',
      });
    expect(rev.status).toBe(201);
    const revId = rev.body.review._id;

    const editRev = await buyer.agent
      .put(`/api/reviews/${revId}`)
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ rating: 5, comment: 'Actually spotted bonus notes inside, 5 stars!' });
    expect(editRev.status).toBe(200);
    expect((await User.findById(regS.body.user._id)).ratingAverage).toBe(5);

    const delRev = await buyer.agent
      .delete(`/api/reviews/${revId}`)
      .set('X-XSRF-TOKEN', buyer.csrfToken);
    expect(delRev.status).toBe(200);

    const resetSeller = await User.findById(regS.body.user._id);
    expect(resetSeller.ratingAverage).toBe(0);
    expect(resetSeller.ratingCount).toBe(0);
  });
});
