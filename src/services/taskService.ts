import { Task } from '@prisma/client';
import { db } from './database';
import { CreateTaskInput, UpdateTaskInput, TaskQuery, AppError } from '../types/task';

export class TaskService {
  async getAllTasks(userId: string, query: TaskQuery): Promise<Task[]> {
    const { completed, sort, order } = query;
    
    const where = {
      userId,
      ...(completed !== undefined && { completed }),
    };
    
    const orderBy = sort ? { [sort]: order } : { createdAt: order };
    
    return db.task.findMany({
      where,
      orderBy,
    });
  }

  async getTaskById(id: string, userId: string): Promise<Task | null> {
    return db.task.findFirst({
      where: { id, userId },
    });
  }

  async createTask(data: CreateTaskInput, userId: string): Promise<Task> {
    return db.task.create({
      data: {
        ...data,
        userId,
      },
    });
  }

  async updateTask(id: string, data: UpdateTaskInput, userId: string): Promise<Task | null> {
    try {
      const existingTask = await db.task.findFirst({
        where: { id, userId },
      });

      if (!existingTask) {
        return null;
      }

      return await db.task.update({
        where: { id },
        data,
      });
    } catch (error: any) {
      if (error.code === 'P2025') {
        return null;
      }
      throw error;
    }
  }

  async toggleTaskCompletion(id: string, userId: string): Promise<Task | null> {
    try {
      const task = await db.task.findFirst({
        where: { id, userId },
      });

      if (!task) {
        return null;
      }

      return await db.task.update({
        where: { id },
        data: { completed: !task.completed },
      });
    } catch (error: any) {
      if (error.code === 'P2025') {
        return null;
      }
      throw error;
    }
  }

  async deleteTask(id: string, userId: string): Promise<boolean> {
    try {
      const existingTask = await db.task.findFirst({
        where: { id, userId },
      });

      if (!existingTask) {
        return false;
      }

      await db.task.delete({
        where: { id },
      });
      return true;
    } catch (error: any) {
      if (error.code === 'P2025') {
        return false;
      }
      throw error;
    }
  }
}