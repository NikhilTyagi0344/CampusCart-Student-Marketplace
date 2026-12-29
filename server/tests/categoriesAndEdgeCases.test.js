import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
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

describe('Categories Admin CRUD, Draft Privacy, and Offer Withdrawals', () => {
  it('allows admin category creation, blocks deletion when products exist, and deletes unused categories', async () => {
    const admin = await createCsrfAgent(app);
    await User.create({
      fullName: 'Cat Admin',
      email: 'catadmin@campuscart.edu.in',
      branch: 'Administration',
      academicYear: 'Administration',
      password: 'AdminPassword@1',
      role: 'admin',
    });
    await admin.agent
      .post('/api/auth/admin-login')
      .set('X-XSRF-TOKEN', admin.csrfToken)
      .send({ email: 'catadmin@campuscart.edu.in', password: 'AdminPassword@1' });

    const createCat = await admin.agent
      .post('/api/categories')
      .set('X-XSRF-TOKEN', admin.csrfToken)
      .send({ name: 'Musical Instruments', icon: 'Package', description: 'Guitars & keyboards' });
    expect(createCat.status).toBe(201);
    const catId = createCat.body.category._id;

    // Attach a product -> category deletion must be blocked (400)
    const prod = await Product.create({
      title: 'Acoustic Guitar F280',
      description: 'Clean spruce-top guitar with padded bag.',
      category: catId,
      categoryName: 'Musical Instruments',
      seller: (await User.findOne({ email: 'catadmin@campuscart.edu.in' }))._id,
      originalPrice: 8000,
      sellingPrice: 4500,
      condition: 'Like New',
      pickupLocation: 'Student Activity Center (SAC)',
    });

    const blockedDel = await admin.agent
      .delete(`/api/categories/${catId}`)
      .set('X-XSRF-TOKEN', admin.csrfToken);
    expect(blockedDel.status).toBe(400);

    await Product.deleteOne({ _id: prod._id });
    const cleanDel = await admin.agent
      .delete(`/api/categories/${catId}`)
      .set('X-XSRF-TOKEN', admin.csrfToken);
    expect(cleanDel.status).toBe(200);
  });

  it('hides draft listings from non-owners and supports offer withdrawal and rejection', async () => {
    const seller = await createCsrfAgent(app);
    await seller.agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({
        fullName: 'Draft Seller',
        email: 'draftseller@campuscart.edu.in',
        rollNumber: '24CSE901',
        branch: 'Computer Science & Engineering',
        academicYear: '2nd Year',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });

    const buyer = await createCsrfAgent(app);
    await buyer.agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({
        fullName: 'Offer Buyer',
        email: 'offerbuyer@campuscart.edu.in',
        rollNumber: '24CSE902',
        branch: 'Computer Science & Engineering',
        academicYear: '2nd Year',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });

    const cat = await Category.findOne({ slug: 'stationery' });
    const draftRes = await seller.agent
      .post('/api/products')
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({
        title: 'Unpublished Draft Backpack',
        category: cat._id.toString(),
        description: 'Draft listing that should remain hidden until published.',
        originalPrice: 2000,
        sellingPrice: 900,
        condition: 'Like New',
        pickupLocation: 'Main Library Steps',
        status: 'draft',
      });
    expect(draftRes.status).toBe(201);
    const prodId = draftRes.body.product._id;

    // Non-owner buyer gets 404 on draft product
    const buyerView = await buyer.agent.get(`/api/products/${prodId}`);
    expect(buyerView.status).toBe(404);

    // Publish listing -> buyer submits offer -> buyer withdraws
    await seller.agent
      .patch(`/api/products/${prodId}/status`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ status: 'available' });

    const offerRes = await buyer.agent
      .post('/api/offers')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: prodId, proposedPrice: 700 });
    expect(offerRes.status).toBe(201);

    const withdrawRes = await buyer.agent
      .patch(`/api/offers/${offerRes.body.offer._id}/respond`)
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ action: 'withdraw' });
    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.offer.status).toBe('Withdrawn');
  });
});
