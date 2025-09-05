import { mockUser, createMockRequest, createMockResponse, createMockNext, expectAppError } from '../setup/testUtils';
import { ZodError } from 'zod';

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  verifyToken: jest.fn(),
};

jest.mock('../../services/authService', () => ({
  AuthService: jest.fn().mockImplementation(() => mockAuthService)
}));

import { register, login } from '../../controllers/authController';

describe('AuthController', () => {
  let req: any;
  let res: any;
  let next: jest.Mock;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    next = createMockNext();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    const validRegisterData = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
    };

    const authResponse = {
      user: {
        id: mockUser.id,
        email: mockUser.email,
        name: mockUser.name,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
      },
      token: 'jwt-token-123',
    };

    it('should successfully register a new user', async () => {
      req.body = validRegisterData;
      mockAuthService.register.mockResolvedValue(authResponse);

      await register(req, res, next);

      expect(mockAuthService.register).toHaveBeenCalledWith(validRegisterData);
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(authResponse);
      expect(next).not.toHaveBeenCalled();
    });

    it('should handle validation errors for invalid email', async () => {
      req.body = { ...validRegisterData, email: 'invalid-email' };

      await register(req, res, next);

      expect(mockAuthService.register).not.toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
      expect(res.json).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle validation errors for short password', async () => {
      req.body = { ...validRegisterData, password: '123' };

      await register(req, res, next);

      expect(mockAuthService.register).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle validation errors for missing required fields', async () => {
      req.body = { name: 'Test User' };

      await register(req, res, next);

      expect(mockAuthService.register).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle service errors', async () => {
      req.body = validRegisterData;
      const serviceError = new Error('User already exists');
      (serviceError as any).statusCode = 409;
      mockAuthService.register.mockRejectedValue(serviceError);

      await register(req, res, next);

      expect(mockAuthService.register).toHaveBeenCalledWith(validRegisterData);
      expect(res.status).not.toHaveBeenCalled();
      expect(res.json).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(serviceError);
    });

    it('should allow registration without name (optional field)', async () => {
      const dataWithoutName = {
        email: 'test@example.com',
        password: 'password123',
      };
      req.body = dataWithoutName;
      mockAuthService.register.mockResolvedValue(authResponse);

      await register(req, res, next);

      expect(mockAuthService.register).toHaveBeenCalledWith(dataWithoutName);
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(authResponse);
    });
  });

  describe('login', () => {
    const validLoginData = {
      email: 'test@example.com',
      password: 'password123',
    };

    const authResponse = {
      user: {
        id: mockUser.id,
        email: mockUser.email,
        name: mockUser.name,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
      },
      token: 'jwt-token-456',
    };

    it('should successfully login with valid credentials', async () => {
      req.body = validLoginData;
      mockAuthService.login.mockResolvedValue(authResponse);

      await login(req, res, next);

      expect(mockAuthService.login).toHaveBeenCalledWith(validLoginData);
      expect(res.json).toHaveBeenCalledWith(authResponse);
      expect(res.status).not.toHaveBeenCalled(); // login doesn't set status, defaults to 200
      expect(next).not.toHaveBeenCalled();
    });

    it('should handle validation errors for invalid email', async () => {
      req.body = { ...validLoginData, email: 'not-an-email' };

      await login(req, res, next);

      expect(mockAuthService.login).not.toHaveBeenCalled();
      expect(res.json).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle validation errors for empty password', async () => {
      req.body = { ...validLoginData, password: '' };

      await login(req, res, next);

      expect(mockAuthService.login).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle validation errors for missing fields', async () => {
      req.body = { email: 'test@example.com' };

      await login(req, res, next);

      expect(mockAuthService.login).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle authentication failures', async () => {
      req.body = validLoginData;
      const authError = new Error('Invalid credentials');
      (authError as any).statusCode = 401;
      mockAuthService.login.mockRejectedValue(authError);

      await login(req, res, next);

      expect(mockAuthService.login).toHaveBeenCalledWith(validLoginData);
      expect(res.json).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(authError);
    });

    it('should handle service errors', async () => {
      req.body = validLoginData;
      const serviceError = new Error('Database connection failed');
      mockAuthService.login.mockRejectedValue(serviceError);

      await login(req, res, next);

      expect(next).toHaveBeenCalledWith(serviceError);
    });
  });
});