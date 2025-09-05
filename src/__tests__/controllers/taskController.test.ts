import {
  mockTask,
  mockCreateTaskInput,
  mockUpdateTaskInput,
  TEST_USER_ID,
  createMockRequest,
  createMockResponse,
  createMockNext,
  expectAppError,
} from '../setup/testUtils';
import { ZodError } from 'zod';

const mockTaskService = {
  getAllTasks: jest.fn(),
  getTaskById: jest.fn(),
  createTask: jest.fn(),
  updateTask: jest.fn(),
  toggleTaskCompletion: jest.fn(),
  deleteTask: jest.fn(),
};

jest.mock('../../services/taskService', () => ({
  TaskService: jest.fn().mockImplementation(() => mockTaskService)
}));

import {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  toggleTaskCompletion,
  deleteTask,
} from '../../controllers/taskController';

describe('TaskController', () => {
  let req: any;
  let res: any;
  let next: jest.Mock;

  beforeEach(() => {

    req = createMockRequest();
    res = createMockResponse();
    next = createMockNext();
    req.userId = TEST_USER_ID;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllTasks', () => {
    const mockTasks = [mockTask];

    it('should return all tasks for authenticated user', async () => {
      req.query = {};
      mockTaskService.getAllTasks.mockResolvedValue(mockTasks);

      await getAllTasks(req, res, next);

      expect(mockTaskService.getAllTasks).toHaveBeenCalledWith(TEST_USER_ID, { order: 'asc' });
      expect(res.json).toHaveBeenCalledWith(mockTasks);
      expect(next).not.toHaveBeenCalled();
    });

    it('should handle query parameters with filtering', async () => {
      req.query = { completed: 'true', sort: 'dueDate', order: 'desc' };
      const parsedQuery = { completed: true, sort: 'dueDate', order: 'desc' };
      mockTaskService.getAllTasks.mockResolvedValue(mockTasks);

      await getAllTasks(req, res, next);

      expect(mockTaskService.getAllTasks).toHaveBeenCalledWith(TEST_USER_ID, parsedQuery);
      expect(res.json).toHaveBeenCalledWith(mockTasks);
    });

    it('should handle invalid query parameters', async () => {
      req.query = { sort: 'invalid-field' };

      await getAllTasks(req, res, next);

      expect(mockTaskService.getAllTasks).not.toHaveBeenCalled();
      expect(res.json).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle service errors', async () => {
      req.query = {};
      const serviceError = new Error('Database connection failed');
      mockTaskService.getAllTasks.mockRejectedValue(serviceError);

      await getAllTasks(req, res, next);

      expect(next).toHaveBeenCalledWith(serviceError);
      expect(res.json).not.toHaveBeenCalled();
    });

    it('should return empty array when no tasks exist', async () => {
      req.query = {};
      mockTaskService.getAllTasks.mockResolvedValue([]);

      await getAllTasks(req, res, next);

      expect(res.json).toHaveBeenCalledWith([]);
    });
  });

  describe('getTaskById', () => {
    it('should return task when found', async () => {
      req.params = { id: mockTask.id };
      mockTaskService.getTaskById.mockResolvedValue(mockTask);

      await getTaskById(req, res, next);

      expect(mockTaskService.getTaskById).toHaveBeenCalledWith(mockTask.id, TEST_USER_ID);
      expect(res.json).toHaveBeenCalledWith(mockTask);
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 404 when task not found', async () => {
      req.params = { id: 'nonexistent-id' };
      mockTaskService.getTaskById.mockResolvedValue(null);

      await getTaskById(req, res, next);

      expect(mockTaskService.getTaskById).toHaveBeenCalledWith('nonexistent-id', TEST_USER_ID);
      expect(res.json).not.toHaveBeenCalled();
      
      const errorCall = next.mock.calls[0][0];
      expectAppError(errorCall, 404, 'Task not found');
    });

    it('should handle service errors', async () => {
      req.params = { id: mockTask.id };
      const serviceError = new Error('Database error');
      mockTaskService.getTaskById.mockRejectedValue(serviceError);

      await getTaskById(req, res, next);

      expect(next).toHaveBeenCalledWith(serviceError);
      expect(res.json).not.toHaveBeenCalled();
    });
  });

  describe('createTask', () => {
    it('should successfully create a new task', async () => {
      req.body = {
        title: 'New Task',
        description: 'Task description',
        dueDate: '2023-12-31T00:00:00.000Z',
      };
      const createdTask = { ...mockTask, ...req.body };
      mockTaskService.createTask.mockResolvedValue(createdTask);

      await createTask(req, res, next);

      expect(mockTaskService.createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'New Task',
          description: 'Task description',
          dueDate: expect.any(Date),
        }),
        TEST_USER_ID
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(createdTask);
      expect(next).not.toHaveBeenCalled();
    });

    it('should create task with minimal data', async () => {
      req.body = { title: 'Simple Task' };
      const minimalTask = { ...mockTask, title: 'Simple Task' };
      mockTaskService.createTask.mockResolvedValue(minimalTask);

      await createTask(req, res, next);

      expect(mockTaskService.createTask).toHaveBeenCalledWith(
        { title: 'Simple Task' },
        TEST_USER_ID
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(minimalTask);
    });

    it('should handle validation errors for empty title', async () => {
      req.body = { title: '', description: 'Description' };

      await createTask(req, res, next);

      expect(mockTaskService.createTask).not.toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle validation errors for missing title', async () => {
      req.body = { description: 'Description without title' };

      await createTask(req, res, next);

      expect(mockTaskService.createTask).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle validation errors for too long title', async () => {
      req.body = { title: 'x'.repeat(256) };

      await createTask(req, res, next);

      expect(mockTaskService.createTask).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle validation errors for too long description', async () => {
      req.body = {
        title: 'Valid Title',
        description: 'x'.repeat(1001),
      };

      await createTask(req, res, next);

      expect(mockTaskService.createTask).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle invalid date format', async () => {
      req.body = {
        title: 'Valid Title',
        dueDate: 'not-a-date',
      };

      await createTask(req, res, next);

      expect(mockTaskService.createTask).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle service errors', async () => {
      req.body = { title: 'Valid Task' };
      const serviceError = new Error('Database constraint violation');
      mockTaskService.createTask.mockRejectedValue(serviceError);

      await createTask(req, res, next);

      expect(next).toHaveBeenCalledWith(serviceError);
      expect(res.status).not.toHaveBeenCalled();
    });
  });

  describe('updateTask', () => {
    const updateData = {
      title: 'Updated Task',
      description: 'Updated description',
      completed: true,
    };

    it('should successfully update an existing task', async () => {
      req.params = { id: mockTask.id };
      req.body = updateData;
      const updatedTask = { ...mockTask, ...updateData };
      mockTaskService.updateTask.mockResolvedValue(updatedTask);

      await updateTask(req, res, next);

      expect(mockTaskService.updateTask).toHaveBeenCalledWith(
        mockTask.id,
        updateData,
        TEST_USER_ID
      );
      expect(res.json).toHaveBeenCalledWith(updatedTask);
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 404 when task not found', async () => {
      req.params = { id: 'nonexistent-id' };
      req.body = updateData;
      mockTaskService.updateTask.mockResolvedValue(null);

      await updateTask(req, res, next);

      expect(mockTaskService.updateTask).toHaveBeenCalledWith(
        'nonexistent-id',
        updateData,
        TEST_USER_ID
      );
      expect(res.json).not.toHaveBeenCalled();
      
      const errorCall = next.mock.calls[0][0];
      expectAppError(errorCall, 404, 'Task not found');
    });

    it('should handle partial updates', async () => {
      req.params = { id: mockTask.id };
      req.body = { title: 'Only Title Updated' };
      const partialUpdate = { title: 'Only Title Updated' };
      const updatedTask = { ...mockTask, ...partialUpdate };
      mockTaskService.updateTask.mockResolvedValue(updatedTask);

      await updateTask(req, res, next);

      expect(mockTaskService.updateTask).toHaveBeenCalledWith(
        mockTask.id,
        partialUpdate,
        TEST_USER_ID
      );
      expect(res.json).toHaveBeenCalledWith(updatedTask);
    });

    it('should handle validation errors', async () => {
      req.params = { id: mockTask.id };
      req.body = { title: '' }; // Empty title should fail validation

      await updateTask(req, res, next);

      expect(mockTaskService.updateTask).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(expect.any(ZodError));
    });

    it('should handle service errors', async () => {
      req.params = { id: mockTask.id };
      req.body = updateData;
      const serviceError = new Error('Database update failed');
      mockTaskService.updateTask.mockRejectedValue(serviceError);

      await updateTask(req, res, next);

      expect(next).toHaveBeenCalledWith(serviceError);
      expect(res.json).not.toHaveBeenCalled();
    });
  });

  describe('toggleTaskCompletion', () => {
    it('should successfully toggle task completion', async () => {
      req.params = { id: mockTask.id };
      const toggledTask = { ...mockTask, completed: !mockTask.completed };
      mockTaskService.toggleTaskCompletion.mockResolvedValue(toggledTask);

      await toggleTaskCompletion(req, res, next);

      expect(mockTaskService.toggleTaskCompletion).toHaveBeenCalledWith(
        mockTask.id,
        TEST_USER_ID
      );
      expect(res.json).toHaveBeenCalledWith(toggledTask);
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 404 when task not found', async () => {
      req.params = { id: 'nonexistent-id' };
      mockTaskService.toggleTaskCompletion.mockResolvedValue(null);

      await toggleTaskCompletion(req, res, next);

      expect(mockTaskService.toggleTaskCompletion).toHaveBeenCalledWith(
        'nonexistent-id',
        TEST_USER_ID
      );
      expect(res.json).not.toHaveBeenCalled();
      
      const errorCall = next.mock.calls[0][0];
      expectAppError(errorCall, 404, 'Task not found');
    });

    it('should handle service errors', async () => {
      req.params = { id: mockTask.id };
      const serviceError = new Error('Update failed');
      mockTaskService.toggleTaskCompletion.mockRejectedValue(serviceError);

      await toggleTaskCompletion(req, res, next);

      expect(next).toHaveBeenCalledWith(serviceError);
      expect(res.json).not.toHaveBeenCalled();
    });
  });

  describe('deleteTask', () => {
    it('should successfully delete an existing task', async () => {
      req.params = { id: mockTask.id };
      mockTaskService.deleteTask.mockResolvedValue(true);

      await deleteTask(req, res, next);

      expect(mockTaskService.deleteTask).toHaveBeenCalledWith(
        mockTask.id,
        TEST_USER_ID
      );
      expect(res.status).toHaveBeenCalledWith(204);
      expect(res.send).toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 404 when task not found', async () => {
      req.params = { id: 'nonexistent-id' };
      mockTaskService.deleteTask.mockResolvedValue(false);

      await deleteTask(req, res, next);

      expect(mockTaskService.deleteTask).toHaveBeenCalledWith(
        'nonexistent-id',
        TEST_USER_ID
      );
      expect(res.status).not.toHaveBeenCalled();
      expect(res.send).not.toHaveBeenCalled();
      
      const errorCall = next.mock.calls[0][0];
      expectAppError(errorCall, 404, 'Task not found');
    });

    it('should handle service errors', async () => {
      req.params = { id: mockTask.id };
      const serviceError = new Error('Deletion failed');
      mockTaskService.deleteTask.mockRejectedValue(serviceError);

      await deleteTask(req, res, next);

      expect(next).toHaveBeenCalledWith(serviceError);
      expect(res.status).not.toHaveBeenCalled();
      expect(res.send).not.toHaveBeenCalled();
    });
  });
});