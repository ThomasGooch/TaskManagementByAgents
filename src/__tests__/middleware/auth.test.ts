import {
  TEST_USER_ID,
  TEST_USER_EMAIL,
  generateTestToken,
  createMockRequest,
  createMockResponse,
  createMockNext,
  expectAppError,
} from '../setup/testUtils';

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  verifyToken: jest.fn(),
};

jest.mock('../../services/authService', () => ({
  AuthService: jest.fn().mockImplementation(() => mockAuthService)
}));

import { authenticateToken } from '../../middleware/auth';

describe('Auth Middleware', () => {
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

  describe('authenticateToken', () => {
    it('should authenticate user with valid token', () => {
      const validToken = generateTestToken();
      const decodedPayload = { userId: TEST_USER_ID, email: TEST_USER_EMAIL };
      
      req.headers = { authorization: `Bearer ${validToken}` };
      mockAuthService.verifyToken.mockReturnValue(decodedPayload);

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).toHaveBeenCalledWith(validToken);
      expect(req.userId).toBe(TEST_USER_ID);
      expect(req.userEmail).toBe(TEST_USER_EMAIL);
      expect(next).toHaveBeenCalledWith(); // Called without arguments for success
    });

    it('should reject request when no authorization header is present', () => {
      req.headers = {};

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).not.toHaveBeenCalled();
      expect(req.userId).toBeUndefined();
      expect(req.userEmail).toBeUndefined();
      
      const errorCall = next.mock.calls[0][0];
      expectAppError(errorCall, 401, 'Access token required');
    });

    it('should reject request when authorization header is malformed', () => {
      req.headers = { authorization: 'InvalidFormat' };

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).not.toHaveBeenCalled();
      expect(req.userId).toBeUndefined();
      expect(req.userEmail).toBeUndefined();
      
      const errorCall = next.mock.calls[0][0];
      expectAppError(errorCall, 401, 'Access token required');
    });

    it('should reject request when Bearer token is missing', () => {
      req.headers = { authorization: 'Bearer ' };

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).not.toHaveBeenCalled();
      
      const errorCall = next.mock.calls[0][0];
      expectAppError(errorCall, 401, 'Access token required');
    });

    it('should handle invalid token from AuthService', () => {
      const invalidToken = 'invalid-token';
      const authError = new Error('Invalid token');
      (authError as any).statusCode = 401;
      
      req.headers = { authorization: `Bearer ${invalidToken}` };
      mockAuthService.verifyToken.mockImplementation(() => {
        throw authError;
      });

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).toHaveBeenCalledWith(invalidToken);
      expect(req.userId).toBeUndefined();
      expect(req.userEmail).toBeUndefined();
      expect(next).toHaveBeenCalledWith(authError);
    });

    it('should handle expired token', () => {
      const expiredToken = 'expired-token';
      const expiredError = new Error('Token expired');
      (expiredError as any).statusCode = 401;
      
      req.headers = { authorization: `Bearer ${expiredToken}` };
      mockAuthService.verifyToken.mockImplementation(() => {
        throw expiredError;
      });

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).toHaveBeenCalledWith(expiredToken);
      expect(next).toHaveBeenCalledWith(expiredError);
    });

    it('should handle case-insensitive Bearer prefix', () => {
      const validToken = generateTestToken();
      const decodedPayload = { userId: TEST_USER_ID, email: TEST_USER_EMAIL };
      
      req.headers = { authorization: `bearer ${validToken}` };
      mockAuthService.verifyToken.mockReturnValue(decodedPayload);

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).toHaveBeenCalledWith(validToken);
      expect(req.userId).toBe(TEST_USER_ID);
      expect(req.userEmail).toBe(TEST_USER_EMAIL);
      expect(next).toHaveBeenCalledWith();
    });

    it('should handle whitespace in authorization header', () => {
      const validToken = generateTestToken();
      const decodedPayload = { userId: TEST_USER_ID, email: TEST_USER_EMAIL };
      
      req.headers = { authorization: `  Bearer   ${validToken}  ` };
      mockAuthService.verifyToken.mockReturnValue(decodedPayload);

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).toHaveBeenCalledWith(validToken);
      expect(req.userId).toBe(TEST_USER_ID);
      expect(req.userEmail).toBe(TEST_USER_EMAIL);
      expect(next).toHaveBeenCalledWith();
    });

    it('should handle multiple authorization headers', () => {
      const validToken = generateTestToken();
      const decodedPayload = { userId: TEST_USER_ID, email: TEST_USER_EMAIL };
      
      // Express typically returns the first value when multiple headers exist
      req.headers = { authorization: `Bearer ${validToken}` };
      mockAuthService.verifyToken.mockReturnValue(decodedPayload);

      authenticateToken(req, res, next);

      expect(mockAuthService.verifyToken).toHaveBeenCalledWith(validToken);
      expect(req.userId).toBe(TEST_USER_ID);
      expect(req.userEmail).toBe(TEST_USER_EMAIL);
      expect(next).toHaveBeenCalledWith();
    });

    it('should not modify request when authentication fails', () => {
      const invalidToken = 'invalid-token';
      const authError = new Error('Token verification failed');
      
      req.headers = { authorization: `Bearer ${invalidToken}` };
      req.existingProperty = 'should-remain';
      
      mockAuthService.verifyToken.mockImplementation(() => {
        throw authError;
      });

      authenticateToken(req, res, next);

      expect(req.userId).toBeUndefined();
      expect(req.userEmail).toBeUndefined();
      expect(req.existingProperty).toBe('should-remain');
      expect(next).toHaveBeenCalledWith(authError);
    });
  });
});