import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import supertest from 'supertest';
import User from '../models/User.js';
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
});

afterAll(async () => {
  await teardownTestEnv();
});

describe('Authentication & Role Authorization API', () => {
  it('blocks state-changing POST requests missing CSRF token with 403', async () => {
    const res = await supertest(app).post('/api/auth/login').send({
      email: 'test@campuscart.edu.in',
      password: 'Password@123',
    });
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/CSRF/i);
  });

  it('registers a student, hashes password, forces student role, and prevents duplicates', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);

    const payload = {
      fullName: 'Riya Kapoor',
      email: 'riya.kapoor@campuscart.edu.in',
      rollNumber: '24cse201',
      branch: 'Computer Science & Engineering',
      academicYear: '2nd Year',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'admin', // Attempt privilege escalation must be ignored
    };

    const regRes = await agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', csrfToken)
      .send(payload);

    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('student');
    expect(regRes.body.user.rollNumber).toBe('24CSE201');
    expect(regRes.body.user.password).toBeUndefined();

    // Verify DB persistence and password hashing
    const saved = await User.findOne({ email: 'riya.kapoor@campuscart.edu.in' }).select('+password');
    expect(saved).toBeTruthy();
    expect(saved.password).not.toBe('Password@123');

    // Duplicate email rejected with 409
    const dupRes = await agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({ ...payload, rollNumber: '24CSE999' });
    expect(dupRes.status).toBe(409);
  });

  it('logs in student with HTTP-only cookie, changes password, and clears cookie on logout', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);
    await User.create({
      fullName: 'Aman Verma',
      email: 'aman@campuscart.edu.in',
      rollNumber: '24ECE105',
      branch: 'Electronics & Communication',
      academicYear: '2nd Year',
      password: 'OldPassword@1',
      role: 'student',
    });

    const badLogin = await agent
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({ email: 'aman@campuscart.edu.in', password: 'WrongPassword' });
    expect(badLogin.status).toBe(401);

    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({ email: 'aman@campuscart.edu.in', password: 'OldPassword@1' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers['set-cookie']?.some((c) => c.includes('campuscart_token'))).toBe(true);

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('aman@campuscart.edu.in');

    const sessionAuthed = await agent.get('/api/auth/session');
    expect(sessionAuthed.status).toBe(200);
    expect(sessionAuthed.body.authenticated).toBe(true);
    expect(sessionAuthed.body.user.email).toBe('aman@campuscart.edu.in');

    const pwRes = await agent
      .put('/api/auth/change-password')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({
        currentPassword: 'OldPassword@1',
        newPassword: 'NewPassword@2',
        confirmNewPassword: 'NewPassword@2',
      });
    expect(pwRes.status).toBe(200);

    const logoutRes = await agent.post('/api/auth/logout').set('X-XSRF-TOKEN', csrfToken);
    expect(logoutRes.status).toBe(200);

    const postLogoutMe = await agent.get('/api/auth/me');
    expect(postLogoutMe.status).toBe(401);

    const postLogoutSession = await agent.get('/api/auth/session');
    expect(postLogoutSession.status).toBe(200);
    expect(postLogoutSession.body.authenticated).toBe(false);
    expect(postLogoutSession.body.user).toBeNull();
  });

  it('enforces separate admin login portal and blocks suspended accounts', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);
    await User.create({
      fullName: 'Campus Admin',
      email: 'admin.test@campuscart.edu.in',
      branch: 'Administration',
      academicYear: 'Administration',
      password: 'AdminPass@123',
      role: 'admin',
    });

    const studentPortalAttempt = await agent
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({ email: 'admin.test@campuscart.edu.in', password: 'AdminPass@123' });
    expect(studentPortalAttempt.status).toBe(403);

    const adminPortalLogin = await agent
      .post('/api/auth/admin-login')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({ email: 'admin.test@campuscart.edu.in', password: 'AdminPass@123' });
    expect(adminPortalLogin.status).toBe(200);
    expect(adminPortalLogin.body.user.role).toBe('admin');

    // Suspended student cannot log in
    await User.create({
      fullName: 'Suspended Student',
      email: 'suspended@campuscart.edu.in',
      rollNumber: '24CSE777',
      password: 'Password@123',
      isSuspended: true,
      suspensionReason: 'Spam listings',
    });
    const suspAttempt = await agent
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', csrfToken)
      .send({ email: 'suspended@campuscart.edu.in', password: 'Password@123' });
    expect(suspAttempt.status).toBe(403);
  });
});
