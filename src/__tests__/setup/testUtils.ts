import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

export const TEST_JWT_SECRET = 'test-secret-key';
export const TEST_USER_ID = 'test-user-123';
export const TEST_USER_EMAIL = 'test@example.com';

export const generateTestToken = (userId: string = TEST_USER_ID, email: string = TEST_USER_EMAIL): string => {
  return jwt.sign({ userId, email }, TEST_JWT_SECRET, { expiresIn: '1h' });
};

export const createHashedPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, 10);
};

export const mockUser = {
  id: TEST_USER_ID,
  email: TEST_USER_EMAIL,
  name: 'Test User',
  password: 'hashedPassword123',
  createdAt: new Date('2023-01-01'),
  updatedAt: new Date('2023-01-01'),
};

export const mockTask = {
  id: 'task-123',
  title: 'Test Task',
  description: 'Test task description',
  dueDate: new Date('2023-12-31'),
  completed: false,
  userId: TEST_USER_ID,
  createdAt: new Date('2023-01-01'),
  updatedAt: new Date('2023-01-01'),
};

export const mockCreateTaskInput = {
  title: 'New Test Task',
  description: 'New test task description',
  dueDate: new Date('2023-12-31'),
};

export const mockUpdateTaskInput = {
  title: 'Updated Test Task',
  description: 'Updated test task description',
  completed: true,
};

export const createMockRequest = (body: any = {}, headers: any = {}, params: any = {}, query: any = {}): any => ({
  body,
  headers,
  params,
  query,
});

export const createMockResponse = (): any => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
};

export const createMockNext = (): jest.Mock => jest.fn();

export const expectAppError = (error: any, statusCode: number, message: string) => {
  expect(error).toBeInstanceOf(Error);
  expect(error.statusCode).toBe(statusCode);
  expect(error.message).toBe(message);
};

// Convert task object with Date objects to have string dates for JSON comparison
export const serializeTaskForResponse = (task: any) => ({
  ...task,
  createdAt: typeof task.createdAt === 'string' ? task.createdAt : task.createdAt.toISOString(),
  updatedAt: typeof task.updatedAt === 'string' ? task.updatedAt : task.updatedAt.toISOString(),
  dueDate: task.dueDate ? (typeof task.dueDate === 'string' ? task.dueDate : task.dueDate.toISOString()) : null,
});