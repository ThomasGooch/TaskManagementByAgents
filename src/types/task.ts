import { z } from 'zod';

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  dueDate: z.date().nullable(),
  completed: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
  description: z.string().max(1000, 'Description too long').optional(),
  dueDate: z.string().datetime().optional().transform(val => val ? new Date(val) : undefined),
});

export const UpdateTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
  description: z.string().max(1000, 'Description too long').optional(),
  dueDate: z.string().datetime().optional().transform(val => val ? new Date(val) : undefined),
  completed: z.boolean().optional(),
});

export const TaskQuerySchema = z.object({
  completed: z.string().optional().transform(val => val === 'true' ? true : val === 'false' ? false : undefined),
  sort: z.enum(['createdAt', 'updatedAt', 'dueDate', 'title']).optional(),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
});

export type Task = z.infer<typeof TaskSchema>;
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;
export type TaskQuery = z.infer<typeof TaskQuerySchema>;

export interface AppError extends Error {
  statusCode: number;
}