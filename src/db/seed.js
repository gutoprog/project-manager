import dotenv from 'dotenv';
dotenv.config();

import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../config/database.js';
import { users, projects, projectMembers, tasks, subtasks, comments } from './schema.js';

const SALT_ROUNDS = 12;

async function seed() {
  const db = getDb();

  console.log('🌱 Starting seed...\n');

  // Clear existing data
  await db.delete(comments);
  await db.delete(subtasks);
  await db.delete(tasks);
  await db.delete(projectMembers);
  await db.delete(projects);
  await db.delete(users);

  const now = new Date().toISOString();

  // --- Users ---
  const adminId = uuidv4();
  const member1Id = uuidv4();
  const member2Id = uuidv4();

  const credentials = [
    { id: adminId, name: 'Admin User', email: 'admin@example.com', password: 'admin123', role: 'admin' },
    { id: member1Id, name: 'Alice Johnson', email: 'alice@example.com', password: 'alice123', role: 'member' },
    { id: member2Id, name: 'Bob Smith', email: 'bob@example.com', password: 'bob12345', role: 'member' },
  ];

  for (const cred of credentials) {
    const hashed = await bcrypt.hash(cred.password, SALT_ROUNDS);
    await db.insert(users).values({
      id: cred.id,
      name: cred.name,
      email: cred.email,
      password: hashed,
      role: cred.role,
      createdAt: now,
      updatedAt: now,
    });
  }

  console.log('✅ Users created:');
  for (const cred of credentials) {
    console.log(`   ${cred.role.padEnd(6)} | ${cred.email.padEnd(25)} | password: ${cred.password}`);
  }

  // --- Projects ---
  const project1Id = uuidv4();
  const project2Id = uuidv4();

  await db.insert(projects).values([
    {
      id: project1Id,
      name: 'Website Redesign',
      description: 'Complete overhaul of the company website with modern design',
      status: 'active',
      color: '#6366F1',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      ownerId: adminId,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: project2Id,
      name: 'Mobile App v2',
      description: 'Second version of the mobile application with new features',
      status: 'active',
      color: '#10B981',
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      ownerId: adminId,
      createdAt: now,
      updatedAt: now,
    },
  ]);

  // Add members to projects
  await db.insert(projectMembers).values([
    { projectId: project1Id, userId: adminId, role: 'manager', joinedAt: now },
    { projectId: project1Id, userId: member1Id, role: 'member', joinedAt: now },
    { projectId: project1Id, userId: member2Id, role: 'member', joinedAt: now },
    { projectId: project2Id, userId: adminId, role: 'manager', joinedAt: now },
    { projectId: project2Id, userId: member1Id, role: 'member', joinedAt: now },
  ]);

  console.log('\n✅ Projects created:');
  console.log('   1. Website Redesign (project1)');
  console.log('   2. Mobile App v2 (project2)');

  // --- Tasks ---
  const task1Id = uuidv4();
  const task2Id = uuidv4();
  const task3Id = uuidv4();
  const task4Id = uuidv4();
  const task5Id = uuidv4();
  const task6Id = uuidv4();
  const task7Id = uuidv4();
  const task8Id = uuidv4();

  const taskData = [
    {
      id: task1Id,
      projectId: project1Id,
      title: 'Design new homepage mockup',
      description: 'Create wireframes and high-fidelity mockups for the homepage',
      status: 'done',
      priority: 'high',
      assigneeId: member1Id,
      dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      estimatedHours: 8,
      tags: JSON.stringify(['design', 'ui']),
      position: 0,
      createdById: adminId,
    },
    {
      id: task2Id,
      projectId: project1Id,
      title: 'Implement responsive navigation',
      description: 'Build the responsive navigation component using React',
      status: 'in_progress',
      priority: 'high',
      assigneeId: member2Id,
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      estimatedHours: 6,
      tags: JSON.stringify(['frontend', 'react']),
      position: 0,
      createdById: adminId,
    },
    {
      id: task3Id,
      projectId: project1Id,
      title: 'Write SEO content for all pages',
      description: 'Optimize all page content for search engines',
      status: 'todo',
      priority: 'medium',
      assigneeId: member1Id,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      estimatedHours: 12,
      tags: JSON.stringify(['content', 'seo']),
      position: 0,
      createdById: adminId,
    },
    {
      id: task4Id,
      projectId: project1Id,
      title: 'Set up CI/CD pipeline',
      description: 'Configure GitHub Actions for automated deployments',
      status: 'review',
      priority: 'critical',
      assigneeId: adminId,
      dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
      estimatedHours: 4,
      tags: JSON.stringify(['devops', 'ci-cd']),
      position: 0,
      createdById: adminId,
    },
    {
      id: task5Id,
      projectId: project1Id,
      title: 'Performance optimization audit',
      description: 'Run Lighthouse audits and optimize load times',
      status: 'backlog',
      priority: 'low',
      assigneeId: null,
      dueDate: null,
      estimatedHours: 5,
      tags: JSON.stringify(['performance']),
      position: 0,
      createdById: adminId,
    },
    {
      id: task6Id,
      projectId: project2Id,
      title: 'Design app onboarding flow',
      description: 'Create the user onboarding experience for new users',
      status: 'in_progress',
      priority: 'high',
      assigneeId: member1Id,
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      estimatedHours: 10,
      tags: JSON.stringify(['design', 'ux']),
      position: 0,
      createdById: adminId,
    },
    {
      id: task7Id,
      projectId: project2Id,
      title: 'Integrate push notifications',
      description: 'Set up Firebase Cloud Messaging for push notifications',
      status: 'todo',
      priority: 'medium',
      assigneeId: member1Id,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      estimatedHours: 8,
      tags: JSON.stringify(['mobile', 'notifications']),
      position: 0,
      createdById: adminId,
    },
    {
      id: task8Id,
      projectId: project2Id,
      title: 'Write unit tests for auth module',
      description: 'Achieve 80% test coverage for authentication flows',
      status: 'backlog',
      priority: 'medium',
      assigneeId: null,
      dueDate: null,
      estimatedHours: 6,
      tags: JSON.stringify(['testing', 'auth']),
      position: 0,
      createdById: adminId,
    },
  ];

  for (const task of taskData) {
    await db.insert(tasks).values({
      ...task,
      createdAt: now,
      updatedAt: now,
    });
  }

  console.log('\n✅ Tasks created (8 tasks across different statuses and priorities)');

  // --- Subtasks ---
  const subtask1Id = uuidv4();
  const subtask2Id = uuidv4();
  const subtask3Id = uuidv4();

  await db.insert(subtasks).values([
    {
      id: subtask1Id,
      taskId: task2Id,
      title: 'Create hamburger menu component',
      done: 1,
      position: 0,
      createdAt: now,
    },
    {
      id: subtask2Id,
      taskId: task2Id,
      title: 'Add mobile breakpoints',
      done: 0,
      position: 1,
      createdAt: now,
    },
    {
      id: subtask3Id,
      taskId: task6Id,
      title: 'Write onboarding copy',
      done: 0,
      position: 0,
      createdAt: now,
    },
  ]);

  console.log('✅ Subtasks created (3 subtasks)');

  // --- Comments ---
  const comment1Id = uuidv4();
  const comment2Id = uuidv4();

  await db.insert(comments).values([
    {
      id: comment1Id,
      taskId: task2Id,
      userId: member1Id,
      content: 'I have started working on the hamburger menu. Should be done by EOD.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: comment2Id,
      taskId: task4Id,
      userId: adminId,
      content: 'Pipeline is set up. Waiting for review from the team before merging.',
      createdAt: now,
      updatedAt: now,
    },
  ]);

  console.log('✅ Comments created (2 comments)\n');

  console.log('═══════════════════════════════════════════════════');
  console.log('  SEED COMPLETE — USE THESE CREDENTIALS TO LOGIN');
  console.log('═══════════════════════════════════════════════════');
  console.log('  Admin:   admin@example.com  / admin123');
  console.log('  Member1: alice@example.com  / alice123');
  console.log('  Member2: bob@example.com    / bob12345');
  console.log('═══════════════════════════════════════════════════\n');

  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
