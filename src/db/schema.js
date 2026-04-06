import { pgTable, text, integer, doublePrecision } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  role: text('role').default('member').notNull(),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
});

export const projects = pgTable('projects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  status: text('status').default('active').notNull(),
  color: text('color').default('#6366F1').notNull(),
  deadline: text('deadline'),
  ownerId: text('ownerId').notNull().references(() => users.id),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
});

export const projectMembers = pgTable('project_members', {
  projectId: text('projectId')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  userId: text('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  role: text('role').default('member').notNull(),
  joinedAt: text('joinedAt').notNull(),
});

export const tasks = pgTable('tasks', {
  id: text('id').primaryKey(),
  projectId: text('projectId')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').default('backlog').notNull(),
  priority: text('priority').default('medium').notNull(),
  assigneeId: text('assigneeId').references(() => users.id, { onDelete: 'set null' }),
  dueDate: text('dueDate'),
  estimatedHours: doublePrecision('estimatedHours'),
  tags: text('tags').default('[]').notNull(),
  position: integer('position').default(0).notNull(),
  createdById: text('createdById')
    .notNull()
    .references(() => users.id),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
});

export const comments = pgTable('comments', {
  id: text('id').primaryKey(),
  taskId: text('taskId')
    .notNull()
    .references(() => tasks.id, { onDelete: 'cascade' }),
  userId: text('userId')
    .notNull()
    .references(() => users.id),
  content: text('content').notNull(),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
});

export const subtasks = pgTable('subtasks', {
  id: text('id').primaryKey(),
  taskId: text('taskId')
    .notNull()
    .references(() => tasks.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  done: integer('done').default(0).notNull(),
  position: integer('position').default(0).notNull(),
  createdAt: text('createdAt').notNull(),
});
