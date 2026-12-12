import { describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { AuthService } from '../../src/services/AuthService.js';
import { createAuthenticateMiddleware, requireAdmin } from '../../src/middleware/authMiddleware.js';
import { ForbiddenError, UnauthorizedError } from '../../src/errors/AppError.js';
import type { IUserRepository, UserRecord } from '../../src/repositories/interfaces/IUserRepository.js';

const dummyRepo: IUserRepository = {
  findByEmail: async () => null,
  findById: async () => null,
  create: async (input): Promise<UserRecord> => ({
    id: '1',
    name: input.name,
    email: input.email,
    passwordHash: input.passwordHash,
    role: input.role,
    createdAt: new Date(),
  }),
};

describe('authMiddleware', () => {
  const authService = new AuthService(dummyRepo, 'test-secret', '1h');
  const authenticate = createAuthenticateMiddleware(authService);

  it('calls next with UnauthorizedError when Authorization header is missing', () => {
    const req = { headers: {} } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(err).toBeInstanceOf(UnauthorizedError);
  });

  it('calls next with ForbiddenError when non-admin accesses admin-only route', () => {
    const req = { user: { id: 'u1', email: 'u@example.com', role: 'user' } } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(err).toBeInstanceOf(ForbiddenError);
  });

  it('allows admin users through requireAdmin', () => {
    const req = { user: { id: 'a1', email: 'a@example.com', role: 'admin' } } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });
});
