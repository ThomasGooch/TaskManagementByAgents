import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from './database';
import { RegisterInput, LoginInput, AuthResponse } from '../types/user';
import { AppError } from '../types/task';

export class AuthService {
  private readonly JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
  private readonly JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
  private readonly SALT_ROUNDS = 10;

  async register(data: RegisterInput): Promise<AuthResponse> {
    const existingUser = await db.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      const error: AppError = new Error('User already exists') as AppError;
      error.statusCode = 409;
      throw error;
    }

    const hashedPassword = await bcrypt.hash(data.password, this.SALT_ROUNDS);

    const user = await db.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        name: data.name,
      },
    });

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      this.JWT_SECRET,
      { expiresIn: this.JWT_EXPIRES_IN } as jwt.SignOptions
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      token,
    };
  }

  async login(data: LoginInput): Promise<AuthResponse> {
    const user = await db.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      const error: AppError = new Error('Invalid credentials') as AppError;
      error.statusCode = 401;
      throw error;
    }

    const isValidPassword = await bcrypt.compare(data.password, user.password);

    if (!isValidPassword) {
      const error: AppError = new Error('Invalid credentials') as AppError;
      error.statusCode = 401;
      throw error;
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      this.JWT_SECRET,
      { expiresIn: this.JWT_EXPIRES_IN } as jwt.SignOptions
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      token,
    };
  }

  verifyToken(token: string): { userId: string; email: string } {
    try {
      return jwt.verify(token, this.JWT_SECRET) as { userId: string; email: string };
    } catch (error) {
      const authError: AppError = new Error('Invalid token') as AppError;
      authError.statusCode = 401;
      throw authError;
    }
  }
}