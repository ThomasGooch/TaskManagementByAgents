import { resetMockDatabase } from './mockDatabase';

beforeEach(() => {
  resetMockDatabase();
  process.env.JWT_SECRET = 'test-secret-key';
  process.env.NODE_ENV = 'test';
});