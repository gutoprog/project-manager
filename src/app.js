import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import projectsRoutes from './modules/projects/projects.routes.js';
import { projectTasksRouter, tasksRouter } from './modules/tasks/tasks.routes.js';
import { authenticate } from './middlewares/auth.js';
import { getDashboard } from './modules/tasks/tasks.controller.js';
import { errorHandler } from './middlewares/errorHandler.js';

dotenv.config();

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/projects', projectsRoutes);

// Project-scoped task routes
app.use('/api/v1/projects/:projectId/tasks', (req, _res, next) => {
  req.params.projectId = req.params.projectId;
  next();
}, projectTasksRouter);

// Standalone task routes
app.use('/api/v1/tasks', tasksRouter);

// Comments standalone routes
import { updateComment, deleteComment } from './modules/tasks/tasks.controller.js';
import { body } from 'express-validator';
import { validate } from './middlewares/validate.js';

app.patch(
  '/api/v1/comments/:id',
  authenticate,
  [body('content').trim().notEmpty().withMessage('Content is required')],
  validate,
  updateComment
);

app.delete('/api/v1/comments/:id', authenticate, deleteComment);

// Dashboard
app.get('/api/v1/dashboard', authenticate, getDashboard);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use(errorHandler);

export default app;
