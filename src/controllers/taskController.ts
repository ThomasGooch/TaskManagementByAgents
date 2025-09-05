import { Response, NextFunction } from 'express';
import { TaskService } from '../services/taskService';
import { CreateTaskSchema, UpdateTaskSchema, TaskQuerySchema, AppError } from '../types/task';
import { AuthenticatedRequest } from '../middleware/auth';

const taskService = new TaskService();

export const getAllTasks = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const query = TaskQuerySchema.parse(req.query);
    const tasks = await taskService.getAllTasks(req.userId!, query);
    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

export const getTaskById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const task = await taskService.getTaskById(id, req.userId!);
    
    if (!task) {
      const error: AppError = new Error('Task not found') as AppError;
      error.statusCode = 404;
      return next(error);
    }
    
    res.json(task);
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = CreateTaskSchema.parse(req.body);
    const task = await taskService.createTask(data, req.userId!);
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const data = UpdateTaskSchema.parse(req.body);
    const task = await taskService.updateTask(id, data, req.userId!);
    
    if (!task) {
      const error: AppError = new Error('Task not found') as AppError;
      error.statusCode = 404;
      return next(error);
    }
    
    res.json(task);
  } catch (error) {
    next(error);
  }
};

export const toggleTaskCompletion = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const task = await taskService.toggleTaskCompletion(id, req.userId!);
    
    if (!task) {
      const error: AppError = new Error('Task not found') as AppError;
      error.statusCode = 404;
      return next(error);
    }
    
    res.json(task);
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const success = await taskService.deleteTask(id, req.userId!);
    
    if (!success) {
      const error: AppError = new Error('Task not found') as AppError;
      error.statusCode = 404;
      return next(error);
    }
    
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};