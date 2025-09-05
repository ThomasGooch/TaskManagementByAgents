import { errorHandler } from '../../middleware/errorHandler';
import { AppError } from '../../types/task';
import { ZodError } from 'zod';
import { createMockRequest, createMockResponse, createMockNext } from '../setup/testUtils';

// Mock console.error to avoid noise in test output
const mockConsoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

describe('Error Handler Middleware', () => {
  let req: any;
  let res: any;
  let next: jest.Mock;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    next = createMockNext();
    mockConsoleError.mockClear();
  });

  afterAll(() => {
    mockConsoleError.mockRestore();
  });

  describe('ZodError handling', () => {
    it('should handle ZodError with validation details', () => {
      const zodError = new ZodError([
        {
          code: 'invalid_type',
          expected: 'string',
          received: 'number',
          path: ['email'],
          message: 'Expected string, received number',
        },
        {
          code: 'too_small',
          minimum: 6,
          type: 'string',
          inclusive: true,
          exact: false,
          path: ['password'],
          message: 'String must contain at least 6 character(s)',
        },
      ]);

      errorHandler(zodError, req, res, next);

      expect(console.error).toHaveBeenCalledWith(zodError);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Validation failed',
        details: [
          {
            field: 'email',
            message: 'Expected string, received number',
          },
          {
            field: 'password',
            message: 'String must contain at least 6 character(s)',
          },
        ],
      });
    });

    it('should handle ZodError with nested field paths', () => {
      const zodError = new ZodError([
        {
          code: 'invalid_type',
          expected: 'string',
          received: 'undefined',
          path: ['user', 'profile', 'name'],
          message: 'Required',
        },
      ]);

      errorHandler(zodError, req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Validation failed',
        details: [
          {
            field: 'user.profile.name',
            message: 'Required',
          },
        ],
      });
    });

    it('should handle ZodError with empty path', () => {
      const zodError = new ZodError([
        {
          code: 'custom',
          path: [],
          message: 'Invalid input',
        },
      ]);

      errorHandler(zodError, req, res, next);

      expect(res.json).toHaveBeenCalledWith({
        error: 'Validation failed',
        details: [
          {
            field: '',
            message: 'Invalid input',
          },
        ],
      });
    });
  });

  describe('AppError handling', () => {
    it('should handle AppError with custom status code', () => {
      const appError: AppError = new Error('User not found') as AppError;
      appError.statusCode = 404;

      errorHandler(appError, req, res, next);

      expect(console.error).toHaveBeenCalledWith(appError);
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'User not found',
      });
    });

    it('should handle AppError with 401 Unauthorized', () => {
      const authError: AppError = new Error('Invalid credentials') as AppError;
      authError.statusCode = 401;

      errorHandler(authError, req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Invalid credentials',
      });
    });

    it('should handle AppError with 409 Conflict', () => {
      const conflictError: AppError = new Error('Email already exists') as AppError;
      conflictError.statusCode = 409;

      errorHandler(conflictError, req, res, next);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Email already exists',
      });
    });

    it('should handle AppError with 403 Forbidden', () => {
      const forbiddenError: AppError = new Error('Access denied') as AppError;
      forbiddenError.statusCode = 403;

      errorHandler(forbiddenError, req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Access denied',
      });
    });
  });

  describe('Generic Error handling', () => {
    it('should handle generic Error as 500 Internal Server Error', () => {
      const genericError = new Error('Something went wrong');

      errorHandler(genericError, req, res, next);

      expect(console.error).toHaveBeenCalledWith(genericError);
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Internal server error',
      });
    });

    it('should handle Error with message but no statusCode', () => {
      const errorWithMessage = new Error('Database connection failed');

      errorHandler(errorWithMessage, req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Internal server error',
      });
    });

    it('should handle null or undefined error', () => {
      const nullError = null as any;

      errorHandler(nullError, req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Internal server error',
      });
    });
  });

  describe('Error with statusCode but not AppError interface', () => {
    it('should handle error-like object with statusCode property', () => {
      const errorLikeObject = {
        message: 'Custom error message',
        statusCode: 422,
        name: 'CustomError',
      } as any;

      errorHandler(errorLikeObject, req, res, next);

      expect(res.status).toHaveBeenCalledWith(422);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Custom error message',
      });
    });

    it('should handle error with statusCode 0 (falsy)', () => {
      const errorWithZeroStatus = new Error('Error with zero status');
      (errorWithZeroStatus as any).statusCode = 0;

      errorHandler(errorWithZeroStatus, req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Internal server error',
      });
    });
  });

  describe('Console logging', () => {
    it('should log all types of errors to console', () => {
      const zodError = new ZodError([]);
      const appError = new Error('App error') as AppError;
      appError.statusCode = 400;
      const genericError = new Error('Generic error');

      errorHandler(zodError, req, res, next);
      errorHandler(appError, req, res, next);
      errorHandler(genericError, req, res, next);

      expect(console.error).toHaveBeenCalledTimes(3);
      expect(console.error).toHaveBeenNthCalledWith(1, zodError);
      expect(console.error).toHaveBeenNthCalledWith(2, appError);
      expect(console.error).toHaveBeenNthCalledWith(3, genericError);
    });
  });

  describe('Response format consistency', () => {
    it('should not call next() as this is a terminal middleware', () => {
      const error = new Error('Test error');
      
      errorHandler(error, req, res, next);
      
      expect(next).not.toHaveBeenCalled();
    });

    it('should always return JSON responses', () => {
      const errors = [
        new ZodError([]),
        Object.assign(new Error('App error'), { statusCode: 404 }),
        new Error('Generic error'),
      ];

      errors.forEach((error) => {
        const testRes = createMockResponse();
        errorHandler(error, req, testRes, next);
        expect(testRes.json).toHaveBeenCalled();
        expect(testRes.status).toHaveBeenCalled();
      });
    });
  });
});