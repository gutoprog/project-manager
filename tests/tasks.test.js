import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import app from '../src/app.js';
import { setupTestDb, closeDb } from './setup.js';

let token;
let projectId;
let taskId;

beforeAll(async () => {
  setupTestDb();

  const regRes = await request(app).post('/api/v1/auth/register').send({
    name: 'Task Owner',
    email: `taskowner${Date.now()}@test.com`,
    password: 'taskpass12',
  });
  token = regRes.body.data.token;

  const projRes = await request(app)
    .post('/api/v1/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Task Test Project' });

  projectId = projRes.body.data.project.id;
});

afterAll(() => {
  closeDb();
});

describe('Tasks — Create', () => {
  it('should create a task in a project', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'First task',
        description: 'Task description',
        priority: 'high',
        tags: ['frontend', 'urgent'],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.task.title).toBe('First task');
    expect(res.body.data.task.status).toBe('backlog');
    expect(res.body.data.task.priority).toBe('high');
    expect(Array.isArray(res.body.data.task.tags)).toBe(true);
    expect(res.body.data.task.tags).toContain('frontend');

    taskId = res.body.data.task.id;
  });

  it('should reject task creation without title', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'No title' });

    expect(res.status).toBe(422);
  });

  it('should reject invalid priority', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Bad priority', priority: 'super-urgent' });

    expect(res.status).toBe(422);
  });

  it('should reject creation from non-member', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Non Member',
      email: `nonmember${Date.now()}@test.com`,
      password: 'nonmember1',
    });
    const nonMemberToken = regRes.body.data.token;

    const res = await request(app)
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${nonMemberToken}`)
      .send({ title: 'Sneaky task' });

    expect(res.status).toBe(403);
  });
});

describe('Tasks — List', () => {
  it('should list tasks with pagination', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  it('should filter tasks by status', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${projectId}/tasks?status=backlog`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    res.body.data.forEach((task) => {
      expect(task.status).toBe('backlog');
    });
  });
});

describe('Tasks — Get by ID', () => {
  it('should get task detail with subtasks and comments', async () => {
    const res = await request(app)
      .get(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.task.id).toBe(taskId);
    expect(Array.isArray(res.body.data.task.subtasks)).toBe(true);
    expect(Array.isArray(res.body.data.task.comments)).toBe(true);
  });
});

describe('Tasks — Update', () => {
  it('should update task fields', async () => {
    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Task Title', priority: 'critical' });

    expect(res.status).toBe(200);
    expect(res.body.data.task.title).toBe('Updated Task Title');
    expect(res.body.data.task.priority).toBe('critical');
  });
});

describe('Tasks — Status transition', () => {
  it('should update task status', async () => {
    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'in_progress' });

    expect(res.status).toBe(200);
    expect(res.body.data.task.status).toBe('in_progress');
  });

  it('should reject invalid status', async () => {
    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'invalid_status' });

    expect(res.status).toBe(422);
  });

  it('should transition through all valid statuses', async () => {
    const statuses = ['todo', 'in_progress', 'review', 'done'];

    for (const status of statuses) {
      const res = await request(app)
        .patch(`/api/v1/tasks/${taskId}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status });

      expect(res.status).toBe(200);
      expect(res.body.data.task.status).toBe(status);
    }
  });
});

describe('Tasks — Subtasks', () => {
  let subtaskId;

  it('should create a subtask', async () => {
    const res = await request(app)
      .post(`/api/v1/tasks/${taskId}/subtasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Subtask one' });

    expect(res.status).toBe(201);
    expect(res.body.data.subtask.title).toBe('Subtask one');
    expect(res.body.data.subtask.done).toBe(0);

    subtaskId = res.body.data.subtask.id;
  });

  it('should mark subtask as done', async () => {
    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}/subtasks/${subtaskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ done: true });

    expect(res.status).toBe(200);
    expect(res.body.data.subtask.done).toBe(1);
  });

  it('should delete a subtask', async () => {
    const res = await request(app)
      .delete(`/api/v1/tasks/${taskId}/subtasks/${subtaskId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
  });
});

describe('Tasks — Comments', () => {
  let commentId;

  it('should create a comment', async () => {
    const res = await request(app)
      .post(`/api/v1/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'This is a comment' });

    expect(res.status).toBe(201);
    expect(res.body.data.comment.content).toBe('This is a comment');

    commentId = res.body.data.comment.id;
  });

  it('should list comments', async () => {
    const res = await request(app)
      .get(`/api/v1/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.comments)).toBe(true);
  });

  it('should update a comment', async () => {
    const res = await request(app)
      .patch(`/api/v1/comments/${commentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Updated comment content' });

    expect(res.status).toBe(200);
    expect(res.body.data.comment.content).toBe('Updated comment content');
  });

  it('should delete a comment', async () => {
    const res = await request(app)
      .delete(`/api/v1/comments/${commentId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
  });
});

describe('Tasks — Delete', () => {
  it('should delete a task', async () => {
    const createRes = await request(app)
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Task to delete' });

    const deleteRes = await request(app)
      .delete(`/api/v1/tasks/${createRes.body.data.task.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteRes.status).toBe(200);
  });
});

describe('Dashboard', () => {
  it('should return dashboard data', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalProjects).toBeDefined();
    expect(res.body.data.activeTasks).toBeDefined();
    expect(res.body.data.tasksByStatus).toBeDefined();
    expect(Array.isArray(res.body.data.myTasks)).toBe(true);
  });
});
