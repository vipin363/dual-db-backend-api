
import type { Request, Response } from 'express';

export class ProfileController {
  getProfile(req: Request, res: Response): void {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully',
      data: {
        userId: req.user.userId,
        email: req.user.email,
        role: req.user.role,
      },
    });
  }
}

export const profileController = new ProfileController();

