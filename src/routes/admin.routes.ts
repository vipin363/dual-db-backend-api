
import { Router } from 'express';

import { adminController } from '../controllers/admin.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';

const router = Router();

// Admin-only Dashboard Route
router.get(
  '/dashboard',
  authenticate,
  authorizeRoles('ADMIN'),
  (req, res) => adminController.getDashboard(req, res),
);

export default router;
