import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import app from '../src/app.js';
import { setupTestDb, closeDb } from './setup.js';

let token;
let projectId;

beforeAll(async () => {
  setupTestDb();

  const regRes = await request(app).post('/api/v1/auth/register').send({
    name: 'Project Owner',
    email: `owner${Date.now()}@test.com`,
    password: 'ownerpass1',
  });
  token = regRes.body.data.token;
});

afterAll(() => {
  closeDb();
});

describe('Projects — Create', () => {
  it('should create a new project', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Test Project',
        description: 'A test project',
        color: '#FF5733',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.project.name).toBe('Test Project');
    expect(res.body.data.project.status).toBe('active');

    projectId = res.body.data.project.id;
  });

  it('should reject creation without name', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'No name project' });

    expect(res.status).toBe(422);
  });

  it('should reject unauthenticated creation', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .send({ name: 'Unauth Project' });

    expect(res.status).toBe(401);
  });
});

describe('Projects — List', () => {
  it('should list user projects', async () => {
    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });
});

describe('Projects — Get by ID', () => {
  it('should get project details with members', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.project.id).toBe(projectId);
    expect(Array.isArray(res.body.data.project.members)).toBe(true);
  });

  it('should return 404 for non-existent project', async () => {
    const res = await request(app)
      .get('/api/v1/projects/nonexistent-id')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});

describe('Projects — Update', () => {
  it('should update project name', async () => {
    const res = await request(app)
      .patch(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Project Name' });

    expect(res.status).toBe(200);
    expect(res.body.data.project.name).toBe('Updated Project Name');
  });
});

describe('Projects — Members', () => {
  let member2Token;
  let member2Id;

  beforeAll(async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'New Member',
      email: `member${Date.now()}@test.com`,
      password: 'memberpass1',
    });
    member2Token = regRes.body.data.token;
    member2Id = regRes.body.data.user.id;
  });

  it('should add a member to the project', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: member2Id, role: 'member' });

    expect(res.status).toBe(201);
    expect(res.body.data.member.userId).toBe(member2Id);
  });

  it('should reject duplicate member add', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: member2Id, role: 'member' });

    expect(res.status).toBe(409);
  });

  it('should remove a member', async () => {
    const res = await request(app)
      .delete(`/api/v1/projects/${projectId}/members/${member2Id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
  });
});

describe('Projects — Delete (archive)', () => {
  it('should archive a project', async () => {
    const createRes = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'To Archive' });

    const archiveRes = await request(app)
      .delete(`/api/v1/projects/${createRes.body.data.project.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.data.project.status).toBe('archived');
  });
});
