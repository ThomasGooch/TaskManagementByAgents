import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../services/authService';
import { mockDb, resetMockDatabase } from '../setup/mockDatabase';
import { mockUser, TEST_JWT_SECRET, expectAppError } from '../setup/testUtils';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(),
  verify: jest.fn(),
}));

const mockedBcrypt = bcrypt as any;
const mockedJwt = jwt as any;

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    resetMockDatabase();
    authService = new AuthService();
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.JWT_EXPIRES_IN = '7d';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerData = {
      email: 'newuser@example.com',
      password: 'password123',
      name: 'New User',
    };

    it('should successfully register a new user', async () => {
      mockDb.user.findUnique.mockResolvedValue(null);
      mockedBcrypt.hash.mockResolvedValue('hashedPassword123');
      mockDb.user.create.mockResolvedValue(mockUser);
      mockedJwt.sign.mockReturnValue('jwt-token-123');

      const result = await authService.register(registerData);

      expect(mockDb.user.findUnique).toHaveBeenCalledWith({
        where: { email: registerData.email },
      });
      expect(mockedBcrypt.hash).toHaveBeenCalledWith(registerData.password, 10);
      expect(mockDb.user.create).toHaveBeenCalledWith({
        data: {
          email: registerData.email,
          password: 'hashedPassword123',
          name: registerData.name,
        },
      });
      expect(mockedJwt.sign).toHaveBeenCalledWith(
        { userId: mockUser.id, email: mockUser.email },
        TEST_JWT_SECRET,
        { expiresIn: '7d' }
      );
      expect(result).toEqual({
        user: {
          id: mockUser.id,
          email: mockUser.email,
          name: mockUser.name,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
        token: 'jwt-token-123',
      });
    });

    it('should throw error if user already exists', async () => {
      mockDb.user.findUnique.mockResolvedValue(mockUser);

      await expect(authService.register(registerData)).rejects.toThrow();
      
      try {
        await authService.register(registerData);
      } catch (error) {
        expectAppError(error, 409, 'User already exists');
      }

      expect(mockDb.user.create).not.toHaveBeenCalled();
      expect(mockedBcrypt.hash).not.toHaveBeenCalled();
    });

    it('should handle database errors during registration', async () => {
      const dbError = new Error('Database connection failed');
      mockDb.user.findUnique.mockResolvedValue(null);
      mockDb.user.create.mockRejectedValue(dbError);
      mockedBcrypt.hash.mockResolvedValue('hashedPassword123');

      await expect(authService.register(registerData)).rejects.toThrow('Database connection failed');
    });

    it('should handle bcrypt hashing errors', async () => {
      const hashError = new Error('Hash failed');
      mockDb.user.findUnique.mockResolvedValue(null);
      mockedBcrypt.hash.mockRejectedValue(hashError);

      await expect(authService.register(registerData)).rejects.toThrow('Hash failed');
      expect(mockDb.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    const loginData = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should successfully login with valid credentials', async () => {
      mockDb.user.findUnique.mockResolvedValue(mockUser);
      mockedBcrypt.compare.mockResolvedValue(true);
      mockedJwt.sign.mockReturnValue('jwt-token-456');

      const result = await authService.login(loginData);

      expect(mockDb.user.findUnique).toHaveBeenCalledWith({
        where: { email: loginData.email },
      });
      expect(mockedBcrypt.compare).toHaveBeenCalledWith(loginData.password, mockUser.password);
      expect(mockedJwt.sign).toHaveBeenCalledWith(
        { userId: mockUser.id, email: mockUser.email },
        TEST_JWT_SECRET,
        { expiresIn: '7d' }
      );
      expect(result).toEqual({
        user: {
          id: mockUser.id,
          email: mockUser.email,
          name: mockUser.name,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
        token: 'jwt-token-456',
      });
    });

    it('should throw error if user does not exist', async () => {
      mockDb.user.findUnique.mockResolvedValue(null);

      try {
        await authService.login(loginData);
      } catch (error) {
        expectAppError(error, 401, 'Invalid credentials');
      }

      expect(mockedBcrypt.compare).not.toHaveBeenCalled();
      expect(mockedJwt.sign).not.toHaveBeenCalled();
    });

    it('should throw error if password is invalid', async () => {
      mockDb.user.findUnique.mockResolvedValue(mockUser);
      mockedBcrypt.compare.mockResolvedValue(false);

      try {
        await authService.login(loginData);
      } catch (error) {
        expectAppError(error, 401, 'Invalid credentials');
      }

      expect(mockedJwt.sign).not.toHaveBeenCalled();
    });

    it('should handle bcrypt comparison errors', async () => {
      const compareError = new Error('Comparison failed');
      mockDb.user.findUnique.mockResolvedValue(mockUser);
      mockedBcrypt.compare.mockRejectedValue(compareError);

      await expect(authService.login(loginData)).rejects.toThrow('Comparison failed');
    });
  });

  describe('verifyToken', () => {
    const validToken = 'valid-jwt-token';
    const decodedPayload = { userId: mockUser.id, email: mockUser.email };

    it('should successfully verify a valid token', () => {
      mockedJwt.verify.mockReturnValue(decodedPayload);

      const result = authService.verifyToken(validToken);

      expect(mockedJwt.verify).toHaveBeenCalledWith(validToken, TEST_JWT_SECRET);
      expect(result).toEqual(decodedPayload);
    });

    it('should throw error for invalid token', () => {
      const jwtError = new Error('Invalid token');
      mockedJwt.verify.mockImplementation(() => {
        throw jwtError;
      });

      try {
        authService.verifyToken('invalid-token');
      } catch (error) {
        expectAppError(error, 401, 'Invalid token');
      }
    });

    it('should handle expired token', () => {
      const expiredError = { name: 'TokenExpiredError', message: 'jwt expired' };
      mockedJwt.verify.mockImplementation(() => {
        throw expiredError;
      });

      try {
        authService.verifyToken('expired-token');
      } catch (error) {
        expectAppError(error, 401, 'Invalid token');
      }
    });

    it('should handle malformed token', () => {
      const malformedError = { name: 'JsonWebTokenError', message: 'invalid signature' };
      mockedJwt.verify.mockImplementation(() => {
        throw malformedError;
      });

      try {
        authService.verifyToken('malformed-token');
      } catch (error) {
        expectAppError(error, 401, 'Invalid token');
      }
    });
  });

  describe('environment variable handling', () => {
    it('should use default JWT_SECRET if not set', () => {
      delete process.env.JWT_SECRET;
      const newAuthService = new AuthService();
      mockedJwt.verify.mockReturnValue({ userId: '123', email: 'test@example.com' });
      
      newAuthService.verifyToken('test-token');
      
      expect(mockedJwt.verify).toHaveBeenCalledWith('test-token', 'your-secret-key');
    });

    it('should use default JWT_EXPIRES_IN if not set', async () => {
      delete process.env.JWT_EXPIRES_IN;
      mockDb.user.findUnique.mockResolvedValue(null);
      mockedBcrypt.hash.mockResolvedValue('hashed');
      mockDb.user.create.mockResolvedValue(mockUser);
      mockedJwt.sign.mockReturnValue('token');

      const newAuthService = new AuthService();
      await newAuthService.register({
        email: 'test@example.com',
        password: 'password',
      });

      expect(mockedJwt.sign).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        { expiresIn: '7d' }
      );
    });
  });
});