import { describe, expect, it, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/AuthService.js';
import type { IUserRepository, UserRecord, CreateUserInput } from '../../src/repositories/interfaces/IUserRepository.js';
import { ConflictError, UnauthorizedError } from '../../src/errors/AppError.js';

class InMemoryUserRepoStub implements IUserRepository {
  private users: UserRecord[] = [];
  private seq = 1;

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.email === email.toLowerCase()) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const record: UserRecord = {
      id: `user-${this.seq++}`,
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date(),
    };
    this.users.push(record);
    return record;
  }
}

describe('AuthService', () => {
  let userRepo: InMemoryUserRepoStub;
  let authService: AuthService;

  beforeEach(() => {
    userRepo = new InMemoryUserRepoStub();
    authService = new AuthService(userRepo, 'test-jwt-secret-key', '1h');
  });

  describe('register', () => {
    it('registers a new user with a hashed password and returns a JWT', async () => {
      const result = await authService.register({
        name: 'Alice',
        email: 'Alice@Example.com',
        password: 'Password123!',
      });

      expect(result.user.id).toBeDefined();
      expect(result.user.email).toBe('alice@example.com');
      expect(result.user.role).toBe('user');
      expect(result.token).toBeTruthy();

      const stored = await userRepo.findByEmail('alice@example.com');
      expect(stored).not.toBeNull();
      expect(stored?.passwordHash).not.toBe('Password123!');
    });

    it('rejects duplicate email registration with ConflictError', async () => {
      await authService.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      await expect(
        authService.register({
          name: 'Alice Two',
          email: 'ALICE@example.com',
          password: 'Password456!',
        }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('login', () => {
    it('authenticates valid credentials and returns user info plus JWT', async () => {
      await authService.register({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'SecretPassword1!',
      });

      const result = await authService.login({
        email: 'bob@example.com',
        password: 'SecretPassword1!',
      });

      expect(result.user.email).toBe('bob@example.com');
      expect(result.token).toBeTruthy();

      const decoded = authService.verifyToken(result.token);
      expect(decoded.sub).toBe(result.user.id);
      expect(decoded.role).toBe('user');
    });

    it('rejects unknown email with UnauthorizedError', async () => {
      await expect(
        authService.login({
          email: 'nobody@example.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('rejects wrong password with UnauthorizedError', async () => {
      await authService.register({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'CorrectPassword1!',
      });

      await expect(
        authService.login({
          email: 'bob@example.com',
          password: 'WrongPassword1!',
        }),
      ).rejects.toThrow(UnauthorizedError);
    });
  });
});
