export const mockDb = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  task: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
};

export const resetMockDatabase = () => {
  Object.values(mockDb.user).forEach(fn => fn.mockReset());
  Object.values(mockDb.task).forEach(fn => fn.mockReset());
};

jest.mock('../../services/database', () => ({
  db: mockDb,
}));