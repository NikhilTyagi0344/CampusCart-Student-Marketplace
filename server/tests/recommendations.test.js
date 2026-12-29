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

describe('Smart Recommendation Engine & Recently Viewed API', () => {
  it('ranks category-matched items higher for logged-in students and returns affordable alternatives', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);
    const reg = await agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({
        fullName: 'Reco Buyer',
        email: 'recobuyer@campuscart.edu.in',
        rollNumber: '24CSE701',
        branch: 'Computer Science & Engineering',
        academicYear: '2nd Year',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });
    expect(reg.status).toBe(201);

    const seller = await User.create({
      fullName: 'Reco Seller',
      email: 'recoseller@campuscart.edu.in',
      rollNumber: '24CSE702',
      password: 'Password@123',
      ratingAverage: 4.9,
      ratingCount: 4,
    });

    const calcCat = await Category.findOne({ slug: 'scientific-calculators' });
    const booksCat = await Category.findOne({ slug: 'academic-books' });

    const [calcExpensive, calcAffordable, bookItem] = await Product.create([
      {
        title: 'Casio fx-991CW Scientific Calculator',
        description: 'Latest university calculator in mint condition.',
        category: calcCat._id,
        categoryName: calcCat.name,
        seller: seller._id,
        originalPrice: 1700,
        sellingPrice: 1100,
        condition: 'Brand New',
        pickupLocation: 'Main Library Steps',
      },
      {
        title: 'Casio fx-82MS Scientific Calculator',
        description: 'Affordable backup calculator for semester exams.',
        category: calcCat._id,
        categoryName: calcCat.name,
        seller: seller._id,
        originalPrice: 650,
        sellingPrice: 320,
        condition: 'Good',
        pickupLocation: 'Main Library Steps',
      },
      {
        title: 'Engineering Physics Reference Book',
        description: 'Clean textbook with zero highlights.',
        category: booksCat._id,
        categoryName: booksCat.name,
        seller: seller._id,
        originalPrice: 800,
        sellingPrice: 350,
        condition: 'Like New',
        pickupLocation: 'Academic Block A Lobby',
      },
    ]);

    // Viewing expensive calculator populates recentlyViewed and returns affordable alternative
    const detailRes = await agent.get(`/api/products/${calcExpensive._id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.affordableAlternatives.some((p) => p._id === calcAffordable._id.toString())).toBe(true);

    // Personalized recommendations prioritize scientific calculators over unrelated books
    const recoRes = await agent.get('/api/products/recommendations');
    expect(recoRes.status).toBe(200);
    expect(recoRes.body.recommended.length).toBeGreaterThanOrEqual(2);
    const recommendedIds = recoRes.body.recommended.map((r) => r._id);
    expect(recommendedIds.indexOf(calcAffordable._id.toString())).toBeLessThan(
      recommendedIds.indexOf(bookItem._id.toString())
    );
  });
});
