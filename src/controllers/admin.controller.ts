
import type { Request, Response } from 'express';

export class AdminController {
  getDashboard(_req: Request, res: Response): void {
    res.status(200).json({
      success: true,
      message: 'Admin dashboard accessed successfully',
      data: {
        dashboard: 'Admin Dashboard',
        permissions: [
          'Manage users',
          'Manage products',
          'View reports',
        ],
      },
    });
  }
}

export const adminController = new AdminController();

