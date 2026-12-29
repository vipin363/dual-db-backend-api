
import type { Request, Response } from 'express';

export const notFoundMiddleware = (
  req: Request,
  res: Response,
): void => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    path: req.originalUrl,
    method: req.method,
  });
};
