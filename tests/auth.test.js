import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import app from '../src/app.js';
import { setupTestDb, closeDb } from './setup.js';

beforeAll(() => {
  setupTestDb();
});

afterAll(() => {
  closeDb();
});

describe('Auth — Register', () => {
  it('should register a new user and return token', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('test@example.com');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('should reject duplicate email', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Another User',
      email: 'duplicate@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Another User',
      email: 'duplicate@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('should reject invalid email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Bad User',
      email: 'not-an-email',
      password: 'password123',
    });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it('should reject short password', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Short Pass',
      email: 'short@example.com',
      password: '123',
    });

    expect(res.status).toBe(422);
  });
});

describe('Auth — Login', () => {
  beforeAll(async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Login User',
      email: 'loginuser@example.com',
      password: 'loginpass',
    });
  });

  it('should login with correct credentials', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'loginuser@example.com',
      password: 'loginpass',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('loginuser@example.com');
  });

  it('should reject wrong password', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'loginuser@example.com',
      password: 'wrongpassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should reject non-existent user', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(401);
  });
});

describe('Health check', () => {
  it('GET /health should return ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.uptime).toBeDefined();
  });
});
