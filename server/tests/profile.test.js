import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearTestDatabase,
  createCsrfAgent,
  setupTestEnv,
  teardownTestEnv,
} from './testApp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
});

afterAll(async () => {
  await teardownTestEnv();
});

describe('User Profile Update & Avatar Upload API', () => {
  it('updates student profile fields, uploads valid avatar, and exposes public seller storefront', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);
    const reg = await agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({
        fullName: 'Profile Tester',
        email: 'profile@campuscart.edu.in',
        rollNumber: '24CSE950',
        branch: 'Information Technology',
        academicYear: '2nd Year',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });
    const userId = reg.body.user._id;

    const updateRes = await agent
      .put('/api/auth/profile')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({
        bio: 'Selling clean semester books and gadgets.',
        hostelOrBlock: 'Boys Hostel C-102',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.user.bio).toContain('semester books');

    const tmpAvatar = path.join(__dirname, 'tmp-avatar.png');
    fs.writeFileSync(tmpAvatar, VALID_PNG_BYTES);
    try {
      const avatarRes = await agent
        .post('/api/auth/avatar')
        .set('X-XSRF-TOKEN', csrfToken)
        .attach('avatar', tmpAvatar);
      expect(avatarRes.status).toBe(200);
      expect(avatarRes.body.avatar).toMatch(/^\/uploads\/avatars\//);

      // Clean up test uploaded avatar file from disk
      const diskPath = path.resolve(__dirname, '..', avatarRes.body.avatar.replace(/^\//, ''));
      fs.unlinkSync(diskPath);
    } finally {
      fs.unlinkSync(tmpAvatar);
    }

    const sellerRes = await agent.get(`/api/auth/sellers/${userId}`);
    expect(sellerRes.status).toBe(200);
    expect(sellerRes.body.seller.fullName).toBe('Profile Tester');
  });
});
