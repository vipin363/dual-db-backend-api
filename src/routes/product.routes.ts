
import { Router } from 'express';

import { productController } from '../controllers/product.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';

const router = Router();

// Public Routes
router.get('/', (req, res, next) =>
  productController.getAllProducts(req, res, next),
);

router.get('/:id', (req, res, next) =>
  productController.getProductById(req, res, next),
);

// Admin-only Routes
router.post(
  '/',
  authenticate,
  authorizeRoles('ADMIN'),
  (req, res, next) => productController.createProduct(req, res, next),
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('ADMIN'),
  (req, res, next) => productController.updateProduct(req, res, next),
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('ADMIN'),
  (req, res, next) => productController.deleteProduct(req, res, next),
);

export default router;
