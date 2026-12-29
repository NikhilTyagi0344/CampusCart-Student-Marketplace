import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Category from '../models/Category.js';
import Wishlist from '../models/Wishlist.js';
import Notification from '../models/Notification.js';
import { ensureDefaultCategories } from '../controllers/categoryController.js';
import {
  clearTestDatabase,
  createCsrfAgent,
  setupTestEnv,
  teardownTestEnv,
} from './testApp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Minimal valid 1x1 PNG buffer (with PNG magic bytes) for Multer upload tests
const VALID_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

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

async function registerAndLogin(email, rollNumber, fullName = 'Test Student') {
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

describe('Products, Image Upload, Search, and Filtering API', () => {
  it('creates listing with Multer image upload, auto-calculates discount, and rejects fake image bytes', async () => {
    const { agent, csrfToken } = await registerAndLogin(
      'seller1@campuscart.edu.in',
      '24CSE301'
    );
    const category = await Category.findOne({ slug: 'scientific-calculators' });

    const tmpValidPng = path.join(__dirname, 'tmp-valid.png');
    const tmpFakePng = path.join(__dirname, 'tmp-fake.png');
    fs.writeFileSync(tmpValidPng, VALID_PNG_BYTES);
    fs.writeFileSync(tmpFakePng, Buffer.from('not-a-real-png-executable'));

    try {
      // Reject non-image disguised with .png extension
      const badUploadRes = await agent
        .post('/api/products')
        .set('X-XSRF-TOKEN', csrfToken)
        .field('title', 'Fake Image Item')
        .field('category', category._id.toString())
        .field('description', 'Testing magic byte upload security validation.')
        .field('originalPrice', '1000')
        .field('sellingPrice', '500')
        .field('condition', 'Good')
        .field('pickupLocation', 'Main Library Steps')
        .attach('images', tmpFakePng);

      expect(badUploadRes.status).toBe(400);
      expect(badUploadRes.body.message).toMatch(/not a valid image/i);

      // Accept valid PNG upload
      const createRes = await agent
        .post('/api/products')
        .set('X-XSRF-TOKEN', csrfToken)
        .field('title', 'Casio fx-991EX Scientific Calculator')
        .field('category', category._id.toString())
        .field('description', 'Mint condition calculator with slide cover and fresh battery.')
        .field('originalPrice', '1600')
        .field('sellingPrice', '800')
        .field('condition', 'Like New')
        .field('brand', 'Casio')
        .field('pickupLocation', 'Main Library Steps')
        .attach('images', tmpValidPng);

      expect(createRes.status).toBe(201);
      expect(createRes.body.product.discountPercent).toBe(50);
      expect(createRes.body.product.images.length).toBe(1);
      const uploadedUrl = createRes.body.product.images[0].url;
      expect(uploadedUrl).toMatch(/^\/uploads\/products\//);

      // Clean up listing via DELETE
      const delRes = await agent
        .delete(`/api/products/${createRes.body.product._id}`)
        .set('X-XSRF-TOKEN', csrfToken);
      expect(delRes.status).toBe(200);
    } finally {
      fs.unlinkSync(tmpValidPng);
      fs.unlinkSync(tmpFakePng);
    }
  });

  it('filters by keyword, category, price range, condition, and sends price-drop alerts to wishlisters', async () => {
    const seller = await registerAndLogin('seller2@campuscart.edu.in', '24CSE302', 'Seller Two');
    const buyer = await registerAndLogin('buyer2@campuscart.edu.in', '24CSE303', 'Buyer Two');

    const booksCat = await Category.findOne({ slug: 'academic-books' });
    const laptopsCat = await Category.findOne({ slug: 'laptops' });

    const p1 = await seller.agent
      .post('/api/products')
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({
        title: 'CLRS Introduction to Algorithms',
        category: booksCat._id.toString(),
        description: 'Clean 4th edition textbook with zero pen highlights.',
        originalPrice: 1800,
        sellingPrice: 700,
        condition: 'Like New',
        brand: 'MIT Press',
        pickupLocation: 'Main Library Steps',
      });
    expect(p1.status).toBe(201);

    const p2 = await seller.agent
      .post('/api/products')
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({
        title: 'Dell Inspiron 15 Laptop',
        category: laptopsCat._id.toString(),
        description: '16GB RAM 512GB SSD coding laptop in great shape.',
        originalPrice: 60000,
        sellingPrice: 35000,
        condition: 'Good',
        brand: 'Dell',
        pickupLocation: 'Student Activity Center (SAC)',
      });
    expect(p2.status).toBe(201);

    // Search & filter by keyword + maxPrice
    const searchRes = await buyer.agent.get('/api/products').query({
      q: 'Algorithms',
      maxPrice: 1000,
      condition: 'Like New',
    });
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.products.length).toBe(1);
    expect(searchRes.body.products[0].title).toContain('Algorithms');

    // View product details increments viewCount
    const detailRes = await buyer.agent.get(`/api/products/${p1.body.product._id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.product.viewCount).toBe(1);

    // Buyer wishlists p1, then seller lowers sellingPrice -> triggers wishlist_price_drop notification
    await buyer.agent
      .post('/api/wishlist/toggle')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: p1.body.product._id });

    const editRes = await seller.agent
      .put(`/api/products/${p1.body.product._id}`)
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ sellingPrice: 550 });
    expect(editRes.status).toBe(200);

    const dropNotif = await Notification.findOne({
      recipient: buyer.user._id,
      type: 'wishlist_price_drop',
    });
    expect(dropNotif).toBeTruthy();

    const wishlistDoc = await Wishlist.findOne({ user: buyer.user._id });
    expect(wishlistDoc.items.length).toBe(1);
  });
});
