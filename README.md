# Task Management API

A production-ready RESTful API for task management built with Node.js, Express, TypeScript, Prisma, and PostgreSQL. Features JWT authentication, comprehensive validation, and full CRUD operations.

## 🚀 Features

### Core Functionality
- **User Authentication** - JWT-based registration and login system
- **Task Management** - Complete CRUD operations for tasks
- **User Isolation** - Tasks are automatically scoped to authenticated users
- **Flexible Queries** - Filter, sort, and paginate tasks
- **Task Completion** - Toggle completion status with dedicated endpoint

### Technical Features
- **TypeScript** - Full type safety throughout the application
- **Input Validation** - Zod schemas for request validation with detailed error messages
- **Database ORM** - Prisma with PostgreSQL for robust data management  
- **Security** - Helmet middleware, CORS, JWT authentication, bcrypt password hashing
- **Error Handling** - Centralized error handling with structured responses
- **Testing** - Comprehensive unit and integration test suite (146 tests)
- **Development Tools** - Hot reload, TypeScript compilation, database management

## 📋 Prerequisites

- Node.js 16+ 
- PostgreSQL 12+
- npm or yarn

## 🛠️ Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd TaskManagementByAgents
   npm install
   ```

2. **Environment setup:**
   ```bash
   cp .env.example .env
   ```
   
   Update `.env` with your configuration:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/taskmanagement"
   JWT_SECRET="your-super-secret-jwt-key"
   JWT_EXPIRES_IN="7d"
   PORT=3000
   ```

3. **Database setup:**
   ```bash
   npm run db:migrate    # Create tables
   npm run db:generate   # Generate Prisma client  
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3000`

## 📚 API Documentation

### Base URL
```
http://localhost:3000
```

### Authentication Flow

1. **Register a new user:**
   ```bash
   POST /api/auth/register
   Content-Type: application/json
   
   {
     "email": "user@example.com",
     "password": "password123",
     "name": "John Doe"  // optional
   }
   ```

2. **Login:**
   ```bash  
   POST /api/auth/login
   Content-Type: application/json
   
   {
     "email": "user@example.com", 
     "password": "password123"
   }
   ```

3. **Use the returned JWT token in subsequent requests:**
   ```bash
   Authorization: Bearer <your-jwt-token>
   ```

### Public Endpoints

#### Health Check
```http
GET /health
```
Returns API health status.

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2025-09-05T18:00:00.000Z"
}
```

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",    // min 6 characters
  "name": "John Doe"           // optional
}
```

**Response (201):**
```json
{
  "user": {
    "id": "cm...",
    "email": "user@example.com",
    "name": "John Doe",
    "createdAt": "2025-09-05T18:00:00.000Z",
    "updatedAt": "2025-09-05T18:00:00.000Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Login User
```http
POST /api/auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200):** Same as registration response.

### Protected Task Endpoints

> **Note:** All task endpoints require `Authorization: Bearer <token>` header

#### List Tasks
```http
GET /api/tasks
```

**Query Parameters:**
- `completed` - Filter by completion status (`true`/`false`)
- `sort` - Sort field (`createdAt`, `updatedAt`, `dueDate`, `title`)
- `order` - Sort order (`asc`, `desc`) - defaults to `asc`

**Examples:**
```bash
GET /api/tasks?completed=false&sort=dueDate&order=asc
GET /api/tasks?completed=true
```

**Response (200):**
```json
[
  {
    "id": "cm...",
    "title": "Complete project",
    "description": "Finish the task management API",
    "dueDate": "2025-12-31T23:59:59.000Z", 
    "completed": false,
    "userId": "cm...",
    "createdAt": "2025-09-05T18:00:00.000Z",
    "updatedAt": "2025-09-05T18:00:00.000Z"
  }
]
```

#### Get Single Task
```http
GET /api/tasks/:id
```

**Response (200):** Single task object (same structure as above)

#### Create Task
```http
POST /api/tasks
```

**Request Body:**
```json
{
  "title": "New task",                    // required, max 255 chars
  "description": "Task description",      // optional, max 1000 chars
  "dueDate": "2025-12-31T23:59:59.000Z"  // optional, ISO 8601 format
}
```

**Response (201):** Created task object

#### Update Task
```http
PUT /api/tasks/:id
```

**Request Body:**
```json
{
  "title": "Updated task title",          // optional
  "description": "Updated description",   // optional  
  "dueDate": "2025-12-31T23:59:59.000Z", // optional
  "completed": true                       // optional
}
```

**Response (200):** Updated task object

#### Toggle Task Completion
```http
PATCH /api/tasks/:id/complete
```

**Response (200):** Updated task object with toggled completion status

#### Delete Task
```http
DELETE /api/tasks/:id
```

**Response (204):** No content

### Error Responses

The API returns structured error responses:

#### Validation Error (400)
```json
{
  "error": "Validation failed",
  "details": [
    {
      "field": "title",
      "message": "Title is required"
    }
  ]
}
```

#### Authentication Error (401)
```json
{
  "error": "Access token required"
}
```

#### Not Found (404)  
```json
{
  "error": "Task not found"
}
```

#### Conflict (409)
```json
{
  "error": "User already exists"
}
```

## 🧪 Testing

The API includes a comprehensive test suite with 146 tests covering:

- **Unit Tests** - Services, controllers, middleware
- **Integration Tests** - Full HTTP request/response cycles
- **Authentication Tests** - JWT token validation
- **Validation Tests** - Input validation and error handling

```bash
# Run all tests
npm test

# Run tests in watch mode  
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## 🗄️ Database Schema

### User Table
- `id` (String, Primary Key) - CUID identifier
- `email` (String, Unique) - User email address
- `password` (String) - Bcrypt hashed password
- `name` (String, Optional) - User display name
- `createdAt` (DateTime) - Registration timestamp
- `updatedAt` (DateTime) - Last update timestamp

### Task Table  
- `id` (String, Primary Key) - CUID identifier
- `title` (String) - Task title (max 255 chars)
- `description` (String, Optional) - Task description (max 1000 chars)
- `dueDate` (DateTime, Optional) - Task due date
- `completed` (Boolean) - Completion status (default: false)
- `userId` (String, Foreign Key) - Reference to User.id
- `createdAt` (DateTime) - Creation timestamp
- `updatedAt` (DateTime) - Last update timestamp

## 🔧 Development Scripts

```bash
# Development
npm run dev          # Start development server with hot reload
npm run build        # TypeScript compilation to dist/
npm run start        # Start production server

# Database  
npm run db:migrate   # Run Prisma migrations
npm run db:generate  # Generate Prisma client after schema changes
npm run db:studio    # Open Prisma Studio database GUI
npm run db:seed      # Seed database (if seed.ts exists)

# Testing
npm test             # Run Jest test suite  
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Generate coverage report
```

## 🏗️ Architecture

### Layered Architecture
```
┌─────────────────┐
│     Routes      │ ← HTTP endpoints, route definitions
├─────────────────┤  
│   Controllers   │ ← Request/response handling, validation
├─────────────────┤
│    Services     │ ← Business logic, database operations  
├─────────────────┤
│   Database      │ ← Prisma ORM, PostgreSQL
└─────────────────┘
```

### Key Components

- **Routes** (`src/routes/`) - Express route definitions
- **Controllers** (`src/controllers/`) - HTTP request handlers
- **Services** (`src/services/`) - Business logic and data access
- **Middleware** (`src/middleware/`) - Authentication, validation, error handling
- **Types** (`src/types/`) - Zod schemas and TypeScript types

### Security Features

- **Password Hashing** - Bcrypt with 10 salt rounds
- **JWT Authentication** - Configurable expiration (default: 7 days)  
- **Input Validation** - Zod schemas prevent malformed data
- **CORS Protection** - Configurable cross-origin requests
- **Security Headers** - Helmet middleware for security headers
- **User Isolation** - Tasks automatically scoped to authenticated users

## 🚀 Production Deployment

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **Set production environment variables:**
   ```bash
   NODE_ENV=production
   DATABASE_URL="your-production-database-url"
   JWT_SECRET="your-production-jwt-secret"
   ```

3. **Run database migrations:**
   ```bash  
   npm run db:migrate
   ```

4. **Start the production server:**
   ```bash
   npm start
   ```

## 🔍 Example Usage

Here's a complete workflow example:

```bash
# 1. Register a user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'

# 2. Login and get token  
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# 3. Create a task (use token from step 2)
curl -X POST http://localhost:3000/api/tasks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Learn API","description":"Study the task management API","dueDate":"2025-12-31T23:59:59.000Z"}'

# 4. Get all tasks
curl -X GET http://localhost:3000/api/tasks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 5. Mark task as complete  
curl -X PATCH http://localhost:3000/api/tasks/TASK_ID/complete \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Run tests (`npm test`)  
4. Commit your changes (`git commit -m 'Add amazing feature'`)
5. Push to the branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

---

**Built with ❤️ using Node.js, TypeScript, Express, Prisma, and PostgreSQL**