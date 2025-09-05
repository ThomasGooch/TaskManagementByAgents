import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createTestApp } from '../setup/testApp';
import { mockDb } from '../setup/mockDatabase';
import { mockUser, TEST_JWT_SECRET } from '../setup/testUtils';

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

describe('Auth Integration Tests', () => {
  const app = createTestApp();

  beforeEach(() => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.JWT_EXPIRES_IN = '7d';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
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

      const response = await request(app)
        .post('/api/auth/register')
        .send(registerData)
        .expect(201);

      expect(response.body).toEqual({
        user: {
          id: mockUser.id,
          email: mockUser.email,
          name: mockUser.name,
          createdAt: mockUser.createdAt.toISOString(),
          updatedAt: mockUser.updatedAt.toISOString(),
        },
        token: 'jwt-token-123',
      });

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
    });

    it('should return 409 when user already exists', async () => {
      mockDb.user.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/register')
        .send(registerData)
        .expect(409);

      expect(response.body).toEqual({
        error: 'User already exists',
      });

      expect(mockDb.user.create).not.toHaveBeenCalled();
      expect(mockedBcrypt.hash).not.toHaveBeenCalled();
    });

    it('should return 400 for invalid email', async () => {
      const invalidData = { ...registerData, email: 'invalid-email' };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toEqual([
        {
          field: 'email',
          message: 'Invalid email address',
        },
      ]);

      expect(mockDb.user.findUnique).not.toHaveBeenCalled();
    });

    it('should return 400 for password too short', async () => {
      const invalidData = { ...registerData, password: '123' };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toEqual([
        {
          field: 'password',
          message: 'Password must be at least 6 characters',
        },
      ]);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toHaveLength(2); // email and password required
    });

    it('should allow registration without name (optional field)', async () => {
      const dataWithoutName = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockDb.user.findUnique.mockResolvedValue(null);
      mockedBcrypt.hash.mockResolvedValue('hashedPassword123');
      mockDb.user.create.mockResolvedValue({ ...mockUser, name: null });
      mockedJwt.sign.mockReturnValue('jwt-token-123');

      const response = await request(app)
        .post('/api/auth/register')
        .send(dataWithoutName)
        .expect(201);

      expect(response.body.user.name).toBeNull();
    });
  });

  describe('POST /api/auth/login', () => {
    const loginData = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should successfully login with valid credentials', async () => {
      mockDb.user.findUnique.mockResolvedValue(mockUser);
      mockedBcrypt.compare.mockResolvedValue(true);
      mockedJwt.sign.mockReturnValue('jwt-token-456');

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body).toEqual({
        user: {
          id: mockUser.id,
          email: mockUser.email,
          name: mockUser.name,
          createdAt: mockUser.createdAt.toISOString(),
          updatedAt: mockUser.updatedAt.toISOString(),
        },
        token: 'jwt-token-456',
      });

      expect(mockDb.user.findUnique).toHaveBeenCalledWith({
        where: { email: loginData.email },
      });
      expect(mockedBcrypt.compare).toHaveBeenCalledWith(loginData.password, mockUser.password);
    });

    it('should return 401 for non-existent user', async () => {
      mockDb.user.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toEqual({
        error: 'Invalid credentials',
      });

      expect(mockedBcrypt.compare).not.toHaveBeenCalled();
      expect(mockedJwt.sign).not.toHaveBeenCalled();
    });

    it('should return 401 for invalid password', async () => {
      mockDb.user.findUnique.mockResolvedValue(mockUser);
      mockedBcrypt.compare.mockResolvedValue(false);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toEqual({
        error: 'Invalid credentials',
      });

      expect(mockedJwt.sign).not.toHaveBeenCalled();
    });

    it('should return 400 for invalid email format', async () => {
      const invalidData = { ...loginData, email: 'not-an-email' };

      const response = await request(app)
        .post('/api/auth/login')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toEqual([
        {
          field: 'email',
          message: 'Invalid email address',
        },
      ]);
    });

    it('should return 400 for empty password', async () => {
      const invalidData = { ...loginData, password: '' };

      const response = await request(app)
        .post('/api/auth/login')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toEqual([
        {
          field: 'password',
          message: 'Password is required',
        },
      ]);
    });

    it('should return 400 for missing fields', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com' })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('Error handling', () => {
    it('should handle database errors during registration', async () => {
      mockDb.user.findUnique.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
        })
        .expect(500);

      expect(response.body).toEqual({
        error: 'Internal server error',
      });
    });

    it('should handle database errors during login', async () => {
      mockDb.user.findUnique.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        })
        .expect(500);

      expect(response.body).toEqual({
        error: 'Internal server error',
      });
    });
  });
});