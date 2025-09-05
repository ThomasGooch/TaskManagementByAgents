import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { AppError } from '../types/task';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
}

const authService = new AuthService();

export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.trim().split(/\s+/)[1];

  if (!token) {
    const error: AppError = new Error('Access token required') as AppError;
    error.statusCode = 401;
    return next(error);
  }

  try {
    const decoded = authService.verifyToken(token);
    req.userId = decoded.userId;
    req.userEmail = decoded.email;
    next();
  } catch (error) {
    next(error);
  }
};