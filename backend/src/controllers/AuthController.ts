import { NextFunction, Request, Response } from 'express';
import type { AuthService } from '../services/AuthService.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

/**
 * HTTP controller for authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = registerSchema.parse(req.body);
      const result = await this.authService.register(parsed);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = loginSchema.parse(req.body);
      const result = await this.authService.login(parsed);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
