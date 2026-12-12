import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.js';

interface MongoDuplicateError extends Error {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

/**
 * Central Express error handler translating domain, validation, and Mongoose errors into consistent JSON responses.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.errors.map((issue) => `${issue.path.join('.') || 'field'}: ${issue.message}`).join('; '),
        details: err.errors,
      },
    });
    return;
  }

  const mongoErr = err as MongoDuplicateError;
  if (mongoErr.code === 11000) {
    const duplicateFields = Object.keys(mongoErr.keyPattern ?? {}).join(', ') || 'resource';
    res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: `Duplicate value for ${duplicateFields}.`,
      },
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      error: {
        code: 'INVALID_ID',
        message: `Invalid identifier for ${err.path}.`,
      },
    });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
}
