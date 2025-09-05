import { TaskService } from '../../services/taskService';
import { mockDb, resetMockDatabase } from '../setup/mockDatabase';
import { 
  mockTask, 
  mockCreateTaskInput, 
  mockUpdateTaskInput, 
  TEST_USER_ID 
} from '../setup/testUtils';

describe('TaskService', () => {
  let taskService: TaskService;
  const otherUserId = 'other-user-123';

  beforeEach(() => {
    resetMockDatabase();
    taskService = new TaskService();
  });

  describe('getAllTasks', () => {
    const mockTasks = [
      { ...mockTask },
      { ...mockTask, id: 'task-456', title: 'Second Task', completed: true },
    ];

    it('should return all tasks for a user without filters', async () => {
      mockDb.task.findMany.mockResolvedValue(mockTasks);

      const result = await taskService.getAllTasks(TEST_USER_ID, { order: 'asc' });

      expect(mockDb.task.findMany).toHaveBeenCalledWith({
        where: { userId: TEST_USER_ID },
        orderBy: { createdAt: 'asc' },
      });
      expect(result).toEqual(mockTasks);
    });

    it('should filter tasks by completion status', async () => {
      const completedTasks = [mockTasks[1]];
      mockDb.task.findMany.mockResolvedValue(completedTasks);

      const result = await taskService.getAllTasks(TEST_USER_ID, { completed: true, order: 'asc' });

      expect(mockDb.task.findMany).toHaveBeenCalledWith({
        where: { userId: TEST_USER_ID, completed: true },
        orderBy: { createdAt: 'asc' },
      });
      expect(result).toEqual(completedTasks);
    });

    it('should sort tasks by specified field and order', async () => {
      mockDb.task.findMany.mockResolvedValue(mockTasks);

      await taskService.getAllTasks(TEST_USER_ID, { sort: 'dueDate', order: 'desc' });

      expect(mockDb.task.findMany).toHaveBeenCalledWith({
        where: { userId: TEST_USER_ID },
        orderBy: { dueDate: 'desc' },
      });
    });

    it('should use default sorting when sort is not specified', async () => {
      mockDb.task.findMany.mockResolvedValue(mockTasks);

      await taskService.getAllTasks(TEST_USER_ID, { order: 'desc' });

      expect(mockDb.task.findMany).toHaveBeenCalledWith({
        where: { userId: TEST_USER_ID },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should handle multiple query parameters', async () => {
      mockDb.task.findMany.mockResolvedValue([]);

      await taskService.getAllTasks(TEST_USER_ID, { 
        completed: false, 
        sort: 'title', 
        order: 'asc' 
      });

      expect(mockDb.task.findMany).toHaveBeenCalledWith({
        where: { userId: TEST_USER_ID, completed: false },
        orderBy: { title: 'asc' },
      });
    });

    it('should handle database errors', async () => {
      const dbError = new Error('Database error');
      mockDb.task.findMany.mockRejectedValue(dbError);

      await expect(taskService.getAllTasks(TEST_USER_ID, { order: 'asc' })).rejects.toThrow('Database error');
    });
  });

  describe('getTaskById', () => {
    it('should return task when found and belongs to user', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);

      const result = await taskService.getTaskById(mockTask.id, TEST_USER_ID);

      expect(mockDb.task.findFirst).toHaveBeenCalledWith({
        where: { id: mockTask.id, userId: TEST_USER_ID },
      });
      expect(result).toEqual(mockTask);
    });

    it('should return null when task not found', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const result = await taskService.getTaskById('nonexistent-id', TEST_USER_ID);

      expect(result).toBeNull();
    });

    it('should return null when task belongs to different user', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const result = await taskService.getTaskById(mockTask.id, otherUserId);

      expect(mockDb.task.findFirst).toHaveBeenCalledWith({
        where: { id: mockTask.id, userId: otherUserId },
      });
      expect(result).toBeNull();
    });

    it('should handle database errors', async () => {
      const dbError = new Error('Database connection lost');
      mockDb.task.findFirst.mockRejectedValue(dbError);

      await expect(taskService.getTaskById(mockTask.id, TEST_USER_ID)).rejects.toThrow('Database connection lost');
    });
  });

  describe('createTask', () => {
    const createdTask = { ...mockTask, ...mockCreateTaskInput };

    it('should successfully create a new task', async () => {
      mockDb.task.create.mockResolvedValue(createdTask);

      const result = await taskService.createTask(mockCreateTaskInput, TEST_USER_ID);

      expect(mockDb.task.create).toHaveBeenCalledWith({
        data: {
          ...mockCreateTaskInput,
          userId: TEST_USER_ID,
        },
      });
      expect(result).toEqual(createdTask);
    });

    it('should create task with minimal data', async () => {
      const minimalInput = { title: 'Simple Task' };
      const minimalTask = { ...mockTask, ...minimalInput };
      mockDb.task.create.mockResolvedValue(minimalTask);

      const result = await taskService.createTask(minimalInput, TEST_USER_ID);

      expect(mockDb.task.create).toHaveBeenCalledWith({
        data: {
          ...minimalInput,
          userId: TEST_USER_ID,
        },
      });
      expect(result).toEqual(minimalTask);
    });

    it('should handle database constraint errors', async () => {
      const constraintError = new Error('Constraint violation');
      mockDb.task.create.mockRejectedValue(constraintError);

      await expect(taskService.createTask(mockCreateTaskInput, TEST_USER_ID)).rejects.toThrow('Constraint violation');
    });
  });

  describe('updateTask', () => {
    const updatedTask = { ...mockTask, ...mockUpdateTaskInput };

    it('should successfully update an existing task', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      mockDb.task.update.mockResolvedValue(updatedTask);

      const result = await taskService.updateTask(mockTask.id, mockUpdateTaskInput, TEST_USER_ID);

      expect(mockDb.task.findFirst).toHaveBeenCalledWith({
        where: { id: mockTask.id, userId: TEST_USER_ID },
      });
      expect(mockDb.task.update).toHaveBeenCalledWith({
        where: { id: mockTask.id },
        data: mockUpdateTaskInput,
      });
      expect(result).toEqual(updatedTask);
    });

    it('should return null when task does not exist', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const result = await taskService.updateTask('nonexistent-id', mockUpdateTaskInput, TEST_USER_ID);

      expect(result).toBeNull();
      expect(mockDb.task.update).not.toHaveBeenCalled();
    });

    it('should return null when task belongs to different user', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const result = await taskService.updateTask(mockTask.id, mockUpdateTaskInput, otherUserId);

      expect(result).toBeNull();
      expect(mockDb.task.update).not.toHaveBeenCalled();
    });

    it('should handle Prisma P2025 error (record not found)', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      const prismaError = new Error('Record not found');
      (prismaError as any).code = 'P2025';
      mockDb.task.update.mockRejectedValue(prismaError);

      const result = await taskService.updateTask(mockTask.id, mockUpdateTaskInput, TEST_USER_ID);

      expect(result).toBeNull();
    });

    it('should rethrow non-P2025 database errors', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      const dbError = new Error('Database connection failed');
      mockDb.task.update.mockRejectedValue(dbError);

      await expect(taskService.updateTask(mockTask.id, mockUpdateTaskInput, TEST_USER_ID))
        .rejects.toThrow('Database connection failed');
    });

    it('should update with partial data', async () => {
      const partialUpdate = { title: 'Updated Title Only' };
      const partiallyUpdatedTask = { ...mockTask, ...partialUpdate };
      
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      mockDb.task.update.mockResolvedValue(partiallyUpdatedTask);

      const result = await taskService.updateTask(mockTask.id, partialUpdate, TEST_USER_ID);

      expect(mockDb.task.update).toHaveBeenCalledWith({
        where: { id: mockTask.id },
        data: partialUpdate,
      });
      expect(result).toEqual(partiallyUpdatedTask);
    });
  });

  describe('toggleTaskCompletion', () => {
    it('should toggle task from incomplete to complete', async () => {
      const incompleteTask = { ...mockTask, completed: false };
      const completedTask = { ...mockTask, completed: true };
      
      mockDb.task.findFirst.mockResolvedValue(incompleteTask);
      mockDb.task.update.mockResolvedValue(completedTask);

      const result = await taskService.toggleTaskCompletion(mockTask.id, TEST_USER_ID);

      expect(mockDb.task.findFirst).toHaveBeenCalledWith({
        where: { id: mockTask.id, userId: TEST_USER_ID },
      });
      expect(mockDb.task.update).toHaveBeenCalledWith({
        where: { id: mockTask.id },
        data: { completed: true },
      });
      expect(result).toEqual(completedTask);
    });

    it('should toggle task from complete to incomplete', async () => {
      const completedTask = { ...mockTask, completed: true };
      const incompleteTask = { ...mockTask, completed: false };
      
      mockDb.task.findFirst.mockResolvedValue(completedTask);
      mockDb.task.update.mockResolvedValue(incompleteTask);

      const result = await taskService.toggleTaskCompletion(mockTask.id, TEST_USER_ID);

      expect(mockDb.task.update).toHaveBeenCalledWith({
        where: { id: mockTask.id },
        data: { completed: false },
      });
      expect(result).toEqual(incompleteTask);
    });

    it('should return null when task does not exist', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const result = await taskService.toggleTaskCompletion('nonexistent-id', TEST_USER_ID);

      expect(result).toBeNull();
      expect(mockDb.task.update).not.toHaveBeenCalled();
    });

    it('should return null when task belongs to different user', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const result = await taskService.toggleTaskCompletion(mockTask.id, otherUserId);

      expect(result).toBeNull();
      expect(mockDb.task.update).not.toHaveBeenCalled();
    });

    it('should handle Prisma P2025 error during update', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      const prismaError = new Error('Record not found');
      (prismaError as any).code = 'P2025';
      mockDb.task.update.mockRejectedValue(prismaError);

      const result = await taskService.toggleTaskCompletion(mockTask.id, TEST_USER_ID);

      expect(result).toBeNull();
    });

    it('should rethrow non-P2025 errors', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      const dbError = new Error('Database timeout');
      mockDb.task.update.mockRejectedValue(dbError);

      await expect(taskService.toggleTaskCompletion(mockTask.id, TEST_USER_ID))
        .rejects.toThrow('Database timeout');
    });
  });

  describe('deleteTask', () => {
    it('should successfully delete an existing task', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      mockDb.task.delete.mockResolvedValue(mockTask);

      const result = await taskService.deleteTask(mockTask.id, TEST_USER_ID);

      expect(mockDb.task.findFirst).toHaveBeenCalledWith({
        where: { id: mockTask.id, userId: TEST_USER_ID },
      });
      expect(mockDb.task.delete).toHaveBeenCalledWith({
        where: { id: mockTask.id },
      });
      expect(result).toBe(true);
    });

    it('should return false when task does not exist', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const result = await taskService.deleteTask('nonexistent-id', TEST_USER_ID);

      expect(result).toBe(false);
      expect(mockDb.task.delete).not.toHaveBeenCalled();
    });

    it('should return false when task belongs to different user', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const result = await taskService.deleteTask(mockTask.id, otherUserId);

      expect(result).toBe(false);
      expect(mockDb.task.delete).not.toHaveBeenCalled();
    });

    it('should handle Prisma P2025 error during deletion', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      const prismaError = new Error('Record not found');
      (prismaError as any).code = 'P2025';
      mockDb.task.delete.mockRejectedValue(prismaError);

      const result = await taskService.deleteTask(mockTask.id, TEST_USER_ID);

      expect(result).toBe(false);
    });

    it('should rethrow non-P2025 database errors', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      const dbError = new Error('Connection lost');
      mockDb.task.delete.mockRejectedValue(dbError);

      await expect(taskService.deleteTask(mockTask.id, TEST_USER_ID))
        .rejects.toThrow('Connection lost');
    });
  });
});