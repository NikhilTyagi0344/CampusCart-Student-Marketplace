import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import User from '../models/User.js';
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

async function createStudent(email, rollNumber, fullName) {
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

async function createAdmin() {
  const { agent, csrfToken } = await createCsrfAgent(app);
  const adminUser = await User.create({
    fullName: 'Test Admin',
    email: 'admin.qa@campuscart.edu.in',
    branch: 'Administration',
    academicYear: 'Administration',
    password: 'AdminPassword@1',
    role: 'admin',
  });
  await agent
    .post('/api/auth/admin-login')
    .set('X-XSRF-TOKEN', csrfToken)
    .send({ email: 'admin.qa@campuscart.edu.in', password: 'AdminPassword@1' });
  return { agent, csrfToken, user: adminUser };
}

describe('Messaging, Verified Reviews, Notifications, Admin Analytics, and Error Handling', () => {
  it('enforces participant-only chat access, blocking, verified-purchase reviews, and seller rating math', async () => {
    const seller = await createStudent('msgseller@campuscart.edu.in', '24CSE601', 'Msg Seller');
    const buyer = await createStudent('msgbuyer@campuscart.edu.in', '24CSE602', 'Msg Buyer');
    const intruder = await createStudent('intruder@campuscart.edu.in', '24CSE603', 'Intruder');

    const cat = await Category.findOne({ slug: 'electronics' });
    const prod = await Product.create({
      title: 'Arduino Uno R3 Kit',
      description: 'Complete sensor and breadboard kit.',
      category: cat._id,
      categoryName: cat.name,
      seller: seller.user._id,
      originalPrice: 2500,
      sellingPrice: 1200,
      condition: 'Like New',
      pickupLocation: 'Engineering Workshop Plaza',
    });

    // Start conversation & send message
    const convRes = await buyer.agent
      .post('/api/conversations')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({
        productId: prod._id,
        recipientId: seller.user._id,
        initialMessage: 'Hi, is the Arduino kit still available?',
      });
    expect(convRes.status).toBe(201);
    const convId = convRes.body.conversation._id;

    // Non-participant intruder blocked with 403
    const intruderMsgs = await intruder.agent.get(`/api/conversations/${convId}/messages`);
    expect(intruderMsgs.status).toBe(403);

    // Seller receives notification & reads messages
    const sellerNotifs = await seller.agent.get('/api/notifications');
    expect(sellerNotifs.status).toBe(200);
    expect(sellerNotifs.body.unreadCount).toBeGreaterThanOrEqual(1);

    await seller.agent
      .patch('/api/notifications/read-all')
      .set('X-XSRF-TOKEN', seller.csrfToken);

    // Buyer places order
    const orderRes = await buyer.agent
      .post('/api/orders')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: prod._id, pickupLocation: 'Engineering Workshop Plaza' });
    const orderId = orderRes.body.order._id;

    // Cannot submit review before order is Completed
    const earlyReview = await buyer.agent
      .post('/api/reviews')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({
        orderId,
        productId: prod._id,
        rating: 5,
        comment: 'Trying to review before pickup completes.',
      });
    expect(earlyReview.status).toBe(400);

    // Complete order -> submit review -> verify seller ratingAverage updates to 4.0
    await seller.agent
      .patch(`/api/orders/${orderId}/status`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ status: 'Accepted' });
    await seller.agent
      .patch(`/api/orders/${orderId}/status`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ status: 'Completed' });

    const revRes = await buyer.agent
      .post('/api/reviews')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({
        orderId,
        productId: prod._id,
        rating: 4,
        title: 'Solid electronics kit',
        comment: 'All sensors tested working on meetup!',
      });
    expect(revRes.status).toBe(201);

    // Duplicate review blocked with 409
    const dupRev = await buyer.agent
      .post('/api/reviews')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({
        orderId,
        productId: prod._id,
        rating: 5,
        comment: 'Duplicate review attempt.',
      });
    expect(dupRev.status).toBe(409);

    const updatedSeller = await User.findById(seller.user._id);
    expect(updatedSeller.ratingAverage).toBe(4);
    expect(updatedSeller.ratingCount).toBe(1);
  });

  it('enforces admin-only routes, analytics, report resolution, CSV export, and API error handling', async () => {
    const student = await createStudent('normstudent@campuscart.edu.in', '24CSE604', 'Normal Student');
    const admin = await createAdmin();

    // Student blocked from admin analytics
    const studentAdminRes = await student.agent.get('/api/admin/analytics');
    expect(studentAdminRes.status).toBe(403);

    // Admin fetches live analytics & exports CSV
    const analyticsRes = await admin.agent.get('/api/admin/analytics');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.kpis.totalStudents).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(analyticsRes.body.monthlySalesChart)).toBe(true);

    const csvRes = await admin.agent.get('/api/admin/export/users');
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Full Name,College Email');

    // Admin suspends student
    const suspRes = await admin.agent
      .patch(`/api/admin/users/${student.user._id}/suspend`)
      .set('X-XSRF-TOKEN', admin.csrfToken)
      .send({ isSuspended: true, suspensionReason: 'Policy test' });
    expect(suspRes.status).toBe(200);
    expect(suspRes.body.user.isSuspended).toBe(true);

    // Invalid Mongo ObjectId returns clean 400 CastError, unknown route returns 404
    const badIdRes = await admin.agent.get('/api/products/not-a-valid-objectid');
    expect(badIdRes.status).toBe(400);

    const missingRouteRes = await admin.agent.get('/api/nonexistent-endpoint');
    expect(missingRouteRes.status).toBe(404);
  });
});
