import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createTestApp } from '../setup/testApp';
import { mockDb } from '../setup/mockDatabase';
import {
  mockTask,
  TEST_USER_ID,
  TEST_JWT_SECRET,
  generateTestToken,
  serializeTaskForResponse,
} from '../setup/testUtils';

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(),
  verify: jest.fn(),
}));

const mockedJwt = jwt as any;

describe('Tasks Integration Tests', () => {
  const app = createTestApp();
  const validToken = generateTestToken();

  beforeEach(() => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    // Mock JWT verification for all requests
    mockedJwt.verify.mockReturnValue({ userId: TEST_USER_ID, email: 'test@example.com' });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/tasks', () => {
    it('should return all tasks for authenticated user', async () => {
      const mockTasks = [mockTask];
      mockDb.task.findMany.mockResolvedValue(mockTasks);

      const response = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toEqual([serializeTaskForResponse(mockTask)]);
      expect(mockDb.task.findMany).toHaveBeenCalledWith({
        where: { userId: TEST_USER_ID },
        orderBy: { createdAt: 'asc' },
      });
    });

    it('should filter tasks by completion status', async () => {
      const completedTasks = [{ ...mockTask, completed: true }];
      mockDb.task.findMany.mockResolvedValue(completedTasks);

      const response = await request(app)
        .get('/api/tasks?completed=true')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toEqual([serializeTaskForResponse({ ...mockTask, completed: true })]);
      expect(mockDb.task.findMany).toHaveBeenCalledWith({
        where: { userId: TEST_USER_ID, completed: true },
        orderBy: { createdAt: 'asc' },
      });
    });

    it('should sort tasks by specified field and order', async () => {
      mockDb.task.findMany.mockResolvedValue([mockTask]);

      await request(app)
        .get('/api/tasks?sort=dueDate&order=desc')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(mockDb.task.findMany).toHaveBeenCalledWith({
        where: { userId: TEST_USER_ID },
        orderBy: { dueDate: 'desc' },
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/tasks')
        .expect(401);

      expect(response.body).toEqual({
        error: 'Access token required',
      });
    });

    it('should return 401 with invalid token', async () => {
      mockedJwt.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      const response = await request(app)
        .get('/api/tasks')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toEqual({
        error: 'Invalid token',
      });
    });

    it('should handle invalid query parameters', async () => {
      const response = await request(app)
        .get('/api/tasks?sort=invalid-field')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('should return specific task for authenticated user', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);

      const response = await request(app)
        .get(`/api/tasks/${mockTask.id}`)
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toEqual(serializeTaskForResponse(mockTask));
      expect(mockDb.task.findFirst).toHaveBeenCalledWith({
        where: { id: mockTask.id, userId: TEST_USER_ID },
      });
    });

    it('should return 404 when task not found', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/tasks/nonexistent-id')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(404);

      expect(response.body).toEqual({
        error: 'Task not found',
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get(`/api/tasks/${mockTask.id}`)
        .expect(401);

      expect(response.body).toEqual({
        error: 'Access token required',
      });
    });
  });

  describe('POST /api/tasks', () => {
    const newTaskData = {
      title: 'New Task',
      description: 'New task description',
      dueDate: '2023-12-31T00:00:00.000Z',
    };

    it('should create new task successfully', async () => {
      const createdTask = { ...mockTask, ...newTaskData, id: 'new-task-id' };
      mockDb.task.create.mockResolvedValue(createdTask);

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${validToken}`)
        .send(newTaskData)
        .expect(201);

      expect(response.body).toEqual(serializeTaskForResponse(createdTask));
      expect(mockDb.task.create).toHaveBeenCalledWith({
        data: {
          title: newTaskData.title,
          description: newTaskData.description,
          dueDate: expect.any(Date),
          userId: TEST_USER_ID,
        },
      });
    });

    it('should create task with minimal data', async () => {
      const minimalData = { title: 'Simple Task' };
      const createdTask = { ...mockTask, ...minimalData };
      mockDb.task.create.mockResolvedValue(createdTask);

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${validToken}`)
        .send(minimalData)
        .expect(201);

      expect(response.body).toEqual(serializeTaskForResponse(createdTask));
      expect(mockDb.task.create).toHaveBeenCalledWith({
        data: {
          title: minimalData.title,
          userId: TEST_USER_ID,
        },
      });
    });

    it('should return 400 for missing title', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ description: 'Task without title' })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });

    it('should return 400 for empty title', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ title: '' })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .send(newTaskData)
        .expect(401);

      expect(response.body).toEqual({
        error: 'Access token required',
      });
    });
  });

  describe('PUT /api/tasks/:id', () => {
    const updateData = {
      title: 'Updated Task',
      description: 'Updated description',
      completed: true,
    };

    it('should update task successfully', async () => {
      const updatedTask = { ...mockTask, ...updateData };
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      mockDb.task.update.mockResolvedValue(updatedTask);

      const response = await request(app)
        .put(`/api/tasks/${mockTask.id}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toEqual(serializeTaskForResponse(updatedTask));
      expect(mockDb.task.update).toHaveBeenCalledWith({
        where: { id: mockTask.id },
        data: updateData,
      });
    });

    it('should return 404 when task not found', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const response = await request(app)
        .put('/api/tasks/nonexistent-id')
        .set('Authorization', `Bearer ${validToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toEqual({
        error: 'Task not found',
      });
    });

    it('should handle partial updates', async () => {
      const partialUpdate = { title: 'Only Title Updated' };
      const updatedTask = { ...mockTask, ...partialUpdate };
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      mockDb.task.update.mockResolvedValue(updatedTask);

      const response = await request(app)
        .put(`/api/tasks/${mockTask.id}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send(partialUpdate)
        .expect(200);

      expect(response.body).toEqual(serializeTaskForResponse(updatedTask));
    });

    it('should return 400 for validation errors', async () => {
      const response = await request(app)
        .put(`/api/tasks/${mockTask.id}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send({ title: '' })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('PATCH /api/tasks/:id/complete', () => {
    it('should toggle task completion successfully', async () => {
      const toggledTask = { ...mockTask, completed: !mockTask.completed };
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      mockDb.task.update.mockResolvedValue(toggledTask);

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}/complete`)
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toEqual(serializeTaskForResponse(toggledTask));
      expect(mockDb.task.update).toHaveBeenCalledWith({
        where: { id: mockTask.id },
        data: { completed: !mockTask.completed },
      });
    });

    it('should return 404 when task not found', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const response = await request(app)
        .patch('/api/tasks/nonexistent-id/complete')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(404);

      expect(response.body).toEqual({
        error: 'Task not found',
      });
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should delete task successfully', async () => {
      mockDb.task.findFirst.mockResolvedValue(mockTask);
      mockDb.task.delete.mockResolvedValue(mockTask);

      const response = await request(app)
        .delete(`/api/tasks/${mockTask.id}`)
        .set('Authorization', `Bearer ${validToken}`)
        .expect(204);

      expect(response.body).toEqual({});
      expect(mockDb.task.delete).toHaveBeenCalledWith({
        where: { id: mockTask.id },
      });
    });

    it('should return 404 when task not found', async () => {
      mockDb.task.findFirst.mockResolvedValue(null);

      const response = await request(app)
        .delete('/api/tasks/nonexistent-id')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(404);

      expect(response.body).toEqual({
        error: 'Task not found',
      });
    });
  });

  describe('Health check endpoint', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'OK',
        timestamp: expect.any(String),
      });
    });
  });

  describe('Error handling', () => {
    it('should handle database errors', async () => {
      mockDb.task.findMany.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(500);

      expect(response.body).toEqual({
        error: 'Internal server error',
      });
    });
  });
});