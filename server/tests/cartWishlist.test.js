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

async function createUser(email, rollNumber) {
  const { agent, csrfToken } = await createCsrfAgent(app);
  const res = await agent
    .post('/api/auth/register')
    .set('X-XSRF-TOKEN', csrfToken)
    .send({
      fullName: `Student ${rollNumber}`,
      email,
      rollNumber,
      branch: 'Computer Science & Engineering',
      academicYear: '2nd Year',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });
  return { agent, csrfToken, user: res.body.user };
}

describe('Shopping Cart & Wishlist API', () => {
  it('supports adding to cart, save-for-later toggling, self-add prevention, and wishlist count syncing', async () => {
    const seller = await createUser('cartseller@campuscart.edu.in', '24CSE401');
    const buyer = await createUser('cartbuyer@campuscart.edu.in', '24CSE402');
    const category = await Category.findOne({ slug: 'headphones' });

    const prod = await Product.create({
      title: 'Sony WH-1000XM4 Wireless Headphones',
      description: 'Excellent noise cancellation for hostel study.',
      category: category._id,
      categoryName: category.name,
      seller: seller.user._id,
      originalPrice: 24000,
      sellingPrice: 12000,
      condition: 'Like New',
      pickupLocation: 'Main Library Steps',
    });

    // Seller cannot add own item to cart
    const selfCartRes = await seller.agent
      .post('/api/cart/items')
      .set('X-XSRF-TOKEN', seller.csrfToken)
      .send({ productId: prod._id });
    expect(selfCartRes.status).toBe(400);

    // Buyer adds to cart
    const addRes = await buyer.agent
      .post('/api/cart/items')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: prod._id });
    expect(addRes.status).toBe(201);
    expect(addRes.body.summary.activeCount).toBe(1);
    expect(addRes.body.summary.subtotalSelling).toBe(12000);
    expect(addRes.body.summary.totalSavings).toBe(12000);

    // Move to save-for-later
    const saveRes = await buyer.agent
      .patch(`/api/cart/items/${prod._id}`)
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ savedForLater: true });
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.summary.activeCount).toBe(0);
    expect(saveRes.body.summary.savedCount).toBe(1);

    // Remove item from cart
    const remRes = await buyer.agent
      .delete(`/api/cart/items/${prod._id}`)
      .set('X-XSRF-TOKEN', buyer.csrfToken);
    expect(remRes.status).toBe(200);
    expect(remRes.body.items.length).toBe(0);

    // Wishlist toggle increments and decrements Product.wishlistCount
    const wishOn = await buyer.agent
      .post('/api/wishlist/toggle')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: prod._id });
    expect(wishOn.status).toBe(200);
    expect(wishOn.body.wishlisted).toBe(true);

    const updatedProd = await Product.findById(prod._id);
    expect(updatedProd.wishlistCount).toBe(1);

    const wishOff = await buyer.agent
      .post('/api/wishlist/toggle')
      .set('X-XSRF-TOKEN', buyer.csrfToken)
      .send({ productId: prod._id });
    expect(wishOff.body.wishlisted).toBe(false);
    const revertedProd = await Product.findById(prod._id);
    expect(revertedProd.wishlistCount).toBe(0);
  });
});
