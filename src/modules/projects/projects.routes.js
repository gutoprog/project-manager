import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as projectsController from './projects.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', projectsController.listProjects);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Project name is required'),
    body('description').optional().trim(),
    body('color').optional().isHexColor().withMessage('Invalid hex color'),
    body('deadline').optional({ nullable: true }).isISO8601().withMessage('Invalid date format'),
    body('status')
      .optional()
      .isIn(['active', 'archived', 'completed'])
      .withMessage('Invalid status'),
  ],
  validate,
  projectsController.createProject
);

router.get('/:id', projectsController.getProject);

router.patch(
  '/:id',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('description').optional().trim(),
    body('color').optional().isHexColor().withMessage('Invalid hex color'),
    body('deadline').optional({ nullable: true }).isISO8601().withMessage('Invalid date format'),
    body('status')
      .optional()
      .isIn(['active', 'archived', 'completed'])
      .withMessage('Invalid status'),
  ],
  validate,
  projectsController.updateProject
);

router.delete('/:id', projectsController.deleteProject);

router.post(
  '/:id/members',
  [
    body('userId').notEmpty().withMessage('userId is required'),
    body('role')
      .optional()
      .isIn(['manager', 'member'])
      .withMessage('Role must be manager or member'),
  ],
  validate,
  projectsController.addMember
);

router.delete('/:id/members/:userId', projectsController.removeMember);

export default router;
