import { z } from 'zod';

// User types
export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().optional(),
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// Task types
export const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  dueDate: z.coerce.date().nullable(),
  completed: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const CreateTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
  description: z.string().max(1000, 'Description too long').optional(),
  dueDate: z.string().optional().transform(val => {
    if (!val || val === '') return undefined;
    // Convert datetime-local format to ISO string
    return new Date(val).toISOString();
  }),
});

export const UpdateTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
  description: z.string().max(1000, 'Description too long').optional(),
  dueDate: z.string().optional().transform(val => {
    if (!val || val === '') return undefined;
    // Convert datetime-local format to ISO string
    return new Date(val).toISOString();
  }),
  completed: z.boolean().optional(),
});

export const TaskQuerySchema = z.object({
  completed: z.boolean().optional(),
  sort: z.enum(['createdAt', 'updatedAt', 'dueDate', 'title']).optional(),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
});

// Inferred types
export type User = z.infer<typeof UserSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;
export type TaskQuery = z.infer<typeof TaskQuerySchema>;

// API response types
export interface AuthResponse {
  user: Omit<User, 'password'>;
  token: string;
}

export interface ApiError {
  message: string;
  statusCode: number;
}