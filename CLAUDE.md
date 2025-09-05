# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Essential Commands

**Development:**
- `npm run dev` - Start backend development server with hot reload using tsx  
- `npm run build` - TypeScript compilation to dist/
- `npm run start` - Run production build

**Frontend Development:**
- `npm run client:install` - Install frontend dependencies
- `npm run client:dev` - Start React frontend development server (port 3000)
- `npm run client:build` - Build React frontend for production
- `npm run dev:full` - Start both backend (port 8000) and frontend (port 3000) servers
- `npm run build:full` - Build both backend and frontend for production

**Database:**
- `npm run db:migrate` - Run Prisma migrations (creates tables)
- `npm run db:generate` - Generate Prisma client after schema changes
- `npm run db:studio` - Open Prisma Studio for database inspection
- `npm run db:seed` - Seed database (if seed.ts exists)

**Testing:**
- `npm test` - Run Jest test suite
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Generate coverage report

## Architecture Overview

This is a full-stack Task Management application with a RESTful API backend and React frontend:

**Backend Stack:** Node.js + Express + TypeScript + Prisma + PostgreSQL + Zod
**Frontend Stack:** React + TypeScript + Vite + TailwindCSS + React Query + React Hook Form

**Request Flow:**
1. **Routes** (`src/routes/`) - Define HTTP endpoints and map to controllers
2. **Controllers** (`src/controllers/`) - Handle HTTP requests/responses, call services
3. **Services** (`src/services/`) - Business logic and database operations via Prisma
4. **Types** (`src/types/`) - Zod schemas for validation and TypeScript types
5. **Middleware** (`src/middleware/`) - Error handling, validation, security

**Data Model:**
- `User` entity with authentication: id (cuid), email (unique), password (hashed), name?, timestamps
- `Task` entity with user relationship: id (cuid), title, description?, dueDate?, completed (boolean), userId (foreign key), timestamps
- Prisma ORM handles database operations, relationships, and type generation

**Authentication & Security:**
- JWT-based authentication with configurable expiration (default: 7d)
- Bcrypt password hashing with 10 salt rounds
- Bearer token authentication required for all task operations
- User-scoped data access (users only see their own tasks)
- Middleware validates JWT tokens and extracts user context

**Validation Strategy:**
- All API inputs validated using Zod schemas in `src/types/task.ts` and `src/types/user.ts`
- Schemas handle transformation (string dates → Date objects) and validation
- Error handler middleware provides structured error responses for validation failures

**Key Patterns:**
- Database client singleton in `src/services/database.ts` with global caching for development
- Centralized error handling with custom `AppError` interface for status codes
- Type-safe request/response handling with Zod schema inference
- Authentication middleware (`src/middleware/auth.ts`) with `AuthenticatedRequest` interface
- Service layer pattern with user context for data isolation

## Database Setup Requirements

Before running the application:
1. Copy `.env.example` to `.env`
2. Set `DATABASE_URL` to PostgreSQL connection string
3. Set `JWT_SECRET` to a secure secret key for JWT signing
4. Set `JWT_EXPIRES_IN` (optional, defaults to 7d)
5. Run `npm run db:migrate` to create tables
6. Run `npm run db:generate` to generate Prisma client

## API Endpoints

**Public Endpoints:**
- `GET /health` - Health check endpoint

**Authentication Endpoints:**
- `POST /api/auth/register` - User registration (email, password, name?)
- `POST /api/auth/login` - User authentication (email, password)

**Protected Task Endpoints (require Bearer token):**
- `GET /api/tasks` - List user's tasks with optional filtering (`?completed=true&sort=dueDate&order=asc`)
- `GET /api/tasks/:id` - Single task retrieval
- `POST /api/tasks` - Create task with validation
- `PUT /api/tasks/:id` - Full task update
- `PATCH /api/tasks/:id/complete` - Toggle task completion status
- `DELETE /api/tasks/:id` - Delete task

**Authentication Flow:**
1. Register: `POST /api/auth/register` → Returns user object + JWT token
2. Login: `POST /api/auth/login` → Returns user object + JWT token  
3. Use token: Include `Authorization: Bearer <token>` header in task requests
4. All task operations are automatically scoped to the authenticated user
- add to memory
- Add to memory
- Add to memory
- Add to Memory
- Add to memory
- add to memory
- Add to memory