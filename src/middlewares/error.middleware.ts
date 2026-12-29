
import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

interface AppError extends Error {
  statusCode?: number;
}

const isPrismaErrorCode = (error: unknown, code: string): boolean => {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code
  );
};

export const errorMiddleware = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  console.error('API Error:', error);

  // Zod Validation Errors
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  // Prisma Unique Constraint Error
  if (isPrismaErrorCode(error, 'P2002')) {
    res.status(409).json({
      success: false,
      message: 'A record with this value already exists',
    });
    return;
  }

  // Prisma Record Not Found
  if (isPrismaErrorCode(error, 'P2025')) {
    res.status(404).json({
      success: false,
      message: 'Requested record not found',
    });
    return;
  }

  // Custom Application Errors
  const appError = error as AppError;
  const statusCode = appError?.statusCode ?? 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? 'Internal server error'
        : appError.message,
  });
};
