import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, requireAdmin } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as usersController from './users.controller.js';

const router = Router();

router.use(authenticate);

router.get('/me', usersController.getMe);

router.patch(
  '/me',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional().isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password')
      .optional()
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  validate,
  usersController.updateMe
);

router.get('/', requireAdmin, usersController.listUsers);
router.get('/:id', usersController.getUserById);

export default router;
