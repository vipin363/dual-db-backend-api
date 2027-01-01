import { Router } from 'express';

import { authController } from '../controllers/auth.controller.js';
import { profileController } from '../controllers/profile.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

// Public Authentication Routes
router.post('/register', (req, res, next) =>
  authController.register(req, res, next),
);

router.post('/login', (req, res, next) =>
  authController.login(req, res, next),
);

router.post('/refresh', (req, res, next) =>
  authController.refresh(req, res, next),
);

router.post('/logout', (req, res, next) =>
  authController.logout(req, res, next),
);

// Protected Profile Route
router.get('/me', authenticate, (req, res) =>
  profileController.getProfile(req, res),
);


export default router;
