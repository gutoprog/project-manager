import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as tasksController from './tasks.controller.js';

// Subtask routes mounted at /tasks/:taskId/subtasks
const subtasksRouter = Router({ mergeParams: true });

subtasksRouter.post(
  '/',
  [body('title').trim().notEmpty().withMessage('Title is required')],
  validate,
  tasksController.createSubtask
);

subtasksRouter.patch(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('done').optional().isBoolean(),
  ],
  validate,
  tasksController.updateSubtask
);

subtasksRouter.delete('/:id', tasksController.deleteSubtask);

// Comments routes mounted at /tasks/:taskId/comments
const commentsRouter = Router({ mergeParams: true });

commentsRouter.get('/', tasksController.listComments);

commentsRouter.post(
  '/',
  [body('content').trim().notEmpty().withMessage('Content is required')],
  validate,
  tasksController.createComment
);

// Project-scoped tasks router — mounted at /projects/:projectId/tasks
const projectTasksRouter = Router({ mergeParams: true });

projectTasksRouter.use(authenticate);

projectTasksRouter.get('/', tasksController.listTasks);

projectTasksRouter.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').optional().trim(),
    body('status')
      .optional()
      .isIn(['backlog', 'todo', 'in_progress', 'review', 'done'])
      .withMessage('Invalid status'),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid priority'),
    body('assigneeId').optional({ nullable: true }),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid date format'),
    body('estimatedHours').optional({ nullable: true }).isFloat({ min: 0 }),
    body('tags').optional().isArray(),
  ],
  validate,
  tasksController.createTask
);

// Standalone tasks router — mounted at /tasks
const tasksRouter = Router();

tasksRouter.use(authenticate);

tasksRouter.get('/:id', tasksController.getTask);

tasksRouter.patch(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().trim(),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid priority'),
    body('assigneeId').optional({ nullable: true }),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid date format'),
    body('estimatedHours').optional({ nullable: true }).isFloat({ min: 0 }),
    body('tags').optional().isArray(),
  ],
  validate,
  tasksController.updateTask
);

tasksRouter.patch(
  '/:id/status',
  [
    body('status')
      .isIn(['backlog', 'todo', 'in_progress', 'review', 'done'])
      .withMessage('Invalid status'),
  ],
  validate,
  tasksController.updateTaskStatus
);

tasksRouter.patch(
  '/:id/reorder',
  [body('position').isInt({ min: 0 }).withMessage('Position must be a non-negative integer')],
  validate,
  tasksController.reorderTask
);

tasksRouter.delete('/:id', tasksController.deleteTask);

tasksRouter.use('/:taskId/subtasks', subtasksRouter);
tasksRouter.use('/:taskId/comments', commentsRouter);

export { projectTasksRouter, tasksRouter };
export default tasksRouter;
