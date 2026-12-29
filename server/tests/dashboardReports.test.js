import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { ensureDefaultCategories } from '../controllers/categoryController.js';
import { toCsv } from '../utils/csvExport.js';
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

describe('Student Dashboard, Listing Reports, and Formula-Safe CSV Export', () => {
  it('neutralizes CSV spreadsheet formula-injection characters', () => {
    const csv = toCsv(
      [{ name: '=CMD()', note: '+1234', safe: 'Aarav, Sharma' }],
      [
        { label: 'Name', key: 'name' },
        { label: 'Note', key: 'note' },
        { label: 'Safe', key: 'safe' },
      ]
    );
    expect(csv).toContain("'=CMD()");
    expect(csv).toContain("'+1234");
    expect(csv).toContain('"Aarav, Sharma"');
  });

  it('returns student dashboard metrics and lets admin resolve reported listings', async () => {
    const studentA = await createCsrfAgent(app);
    const regA = await studentA.agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', studentA.csrfToken)
      .send({
        fullName: 'Dash Student',
        email: 'dashstudent@campuscart.edu.in',
        rollNumber: '24CSE801',
        branch: 'Computer Science & Engineering',
        academicYear: '2nd Year',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });

    const studentB = await createCsrfAgent(app);
    await studentB.agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', studentB.csrfToken)
      .send({
        fullName: 'Reporter Student',
        email: 'reporter@campuscart.edu.in',
        rollNumber: '24CSE802',
        branch: 'Information Technology',
        academicYear: '3rd Year',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });

    const cat = await Category.findOne({ slug: 'others' });
    const prod = await Product.create({
      title: 'Suspicious Campus Listing',
      description: 'Testing listing report and admin takedown workflow.',
      category: cat._id,
      categoryName: cat.name,
      seller: regA.body.user._id,
      originalPrice: 1000,
      sellingPrice: 500,
      condition: 'Good',
      pickupLocation: 'Main Library Steps',
    });

    // Student Dashboard returns activeListings = 1
    const dashRes = await studentA.agent.get('/api/dashboard/student');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.cards.activeListings).toBe(1);
    expect(dashRes.body.salesGraph.length).toBe(6);

    // Student B reports the listing
    const reportRes = await studentB.agent
      .post('/api/reports')
      .set('X-XSRF-TOKEN', studentB.csrfToken)
      .send({
        targetType: 'product',
        targetId: prod._id,
        reason: 'Overpriced or Spam',
        details: 'Duplicate spam post',
      });
    expect(reportRes.status).toBe(201);

    // Admin resolves report with takeAction=true -> listing becomes rejected
    const admin = await createCsrfAgent(app);
    await User.create({
      fullName: 'Admin Mod',
      email: 'adminmod@campuscart.edu.in',
      branch: 'Administration',
      academicYear: 'Administration',
      password: 'AdminPassword@1',
      role: 'admin',
    });
    await admin.agent
      .post('/api/auth/admin-login')
      .set('X-XSRF-TOKEN', admin.csrfToken)
      .send({ email: 'adminmod@campuscart.edu.in', password: 'AdminPassword@1' });

    const resolveRes = await admin.agent
      .patch(`/api/admin/reports/${reportRes.body.report._id}`)
      .set('X-XSRF-TOKEN', admin.csrfToken)
      .send({ status: 'Resolved', takeAction: true, adminNotes: 'Removed spam' });
    expect(resolveRes.status).toBe(200);

    const updatedProd = await Product.findById(prod._id);
    expect(updatedProd.approvalStatus).toBe('rejected');
  });
});
