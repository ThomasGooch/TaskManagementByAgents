# Task Management Application

A full-stack task management application with a RESTful API backend and React frontend. Built with Node.js, Express, TypeScript, Prisma, PostgreSQL, React, and TailwindCSS.

## 🚀 Features

### Frontend Features
- **Modern React UI** - Clean, responsive interface built with React 18 + TypeScript
- **Authentication Flow** - Login and registration forms with validation
- **Task Management** - Complete CRUD operations with intuitive UI
- **Real-time Updates** - Optimistic updates with React Query
- **Filtering & Sorting** - Filter by status, sort by date/title, search functionality
- **Responsive Design** - Mobile-first design with TailwindCSS
- **Form Validation** - Client-side validation matching backend schemas
- **Error Handling** - User-friendly error messages and loading states

### Backend Features
- **RESTful API** - Complete CRUD operations for tasks and authentication
- **JWT Authentication** - Secure token-based authentication
- **User Isolation** - Tasks are automatically scoped to authenticated users
- **Input Validation** - Zod schemas for request validation with detailed error messages
- **Database ORM** - Prisma with PostgreSQL for robust data management
- **Security** - Helmet middleware, CORS, bcrypt password hashing
- **Testing** - Comprehensive unit and integration test suite
- **TypeScript** - Full type safety throughout the application

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** - Fast build tool and dev server
- **TailwindCSS** - Utility-first CSS framework
- **React Query** - Server state management and caching
- **React Hook Form** - Form handling with validation
- **React Router** - Client-side routing with protected routes
- **Axios** - HTTP client with interceptors

### Backend  
- **Node.js** with Express framework
- **TypeScript** - Type-safe development
- **Prisma ORM** - Database toolkit and query builder
- **PostgreSQL** - Primary database
- **Zod** - Schema validation library
- **JWT** - JSON Web Token authentication
- **Bcrypt** - Password hashing
- **Jest** - Testing framework

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL 12+
- npm or yarn

## 🛠️ Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd TaskManagementByAgents
   npm install
   npm run client:install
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
   PORT=8000
   ```

3. **Database setup:**
   ```bash
   npm run db:migrate    # Create tables
   npm run db:generate   # Generate Prisma client  
   ```

4. **Start the application:**
   ```bash
   # Start both backend and frontend servers
   npm run dev:full
   
   # Or start individually:
   npm run dev          # Backend only (port 8000)
   npm run client:dev   # Frontend only (port 3000)
   ```

The application will be available at:
- **Frontend**: `http://localhost:3000` (React app)
- **Backend API**: `http://localhost:8000` (Express server)

## 🎯 Quick Start

1. **Register a new account** at `http://localhost:3000/register`
2. **Login** with your credentials  
3. **Create tasks** using the dashboard interface
4. **Manage your tasks** - mark complete, edit, delete, filter, and sort

## 📚 API Documentation

### Base URL
```
http://localhost:8000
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

#### Login User
```http
POST /api/auth/login
```

### Protected Task Endpoints

> **Note:** All task endpoints require `Authorization: Bearer <token>` header

#### List Tasks
```http
GET /api/tasks
```

**Query Parameters:**
- `completed` - Filter by completion status (`true`/`false`)
- `sort` - Sort field (`createdAt`, `updatedAt`, `dueDate`, `title`)
- `order` - Sort order (`asc`, `desc`)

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

#### Update Task
```http
PUT /api/tasks/:id
```

#### Toggle Task Completion
```http
PATCH /api/tasks/:id/complete
```

#### Delete Task
```http
DELETE /api/tasks/:id
```

## 🧪 Testing

The application includes comprehensive testing:

```bash
# Backend tests (unit + integration)
npm test

# Run tests in watch mode  
npm run test:watch

# Generate coverage report
npm run test:coverage

# Frontend build test
npm run client:build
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

### Full Stack
```bash
npm run dev:full        # Start both backend and frontend servers
npm run build:full      # Build both backend and frontend for production
```

### Backend
```bash
npm run dev            # Start backend development server with hot reload
npm run build          # TypeScript compilation to dist/
npm run start          # Start production backend server
```

### Frontend
```bash
npm run client:dev     # Start React development server
npm run client:build   # Build React app for production
```

### Database  
```bash
npm run db:migrate     # Run Prisma migrations
npm run db:generate    # Generate Prisma client after schema changes
npm run db:studio      # Open Prisma Studio database GUI
npm run db:seed        # Seed database (if seed.ts exists)
```

### Testing
```bash
npm test               # Run backend test suite  
npm run test:watch     # Run tests in watch mode
npm run test:coverage  # Generate coverage report
```

## 🏗️ Architecture

### Full Stack Architecture
```
┌─────────────────────────────────────────┐
│              Frontend (React)            │
│  ┌─────────────┐ ┌─────────────────────┐ │
│  │    Pages    │ │     Components      │ │
│  ├─────────────┤ ├─────────────────────┤ │
│  │   Hooks     │ │      Services       │ │
│  └─────────────┘ └─────────────────────┘ │
└─────────────────┬───────────────────────┘
                  │ HTTP/API Calls
┌─────────────────▼───────────────────────┐
│              Backend (Express)           │
│  ┌─────────────┐ ┌─────────────────────┐ │
│  │   Routes    │ │    Controllers      │ │
│  ├─────────────┤ ├─────────────────────┤ │
│  │  Services   │ │     Middleware      │ │
│  └─────────────┘ └─────────────────────┘ │
└─────────────────┬───────────────────────┘
                  │ Prisma ORM
┌─────────────────▼───────────────────────┐
│              Database (PostgreSQL)       │
└─────────────────────────────────────────┘
```

### Frontend Structure
```
client/
├── src/
│   ├── components/       # Reusable UI components
│   │   ├── auth/        # Authentication components
│   │   └── tasks/       # Task-related components
│   ├── contexts/        # React contexts (auth, etc.)
│   ├── hooks/           # Custom React hooks
│   ├── pages/           # Page components
│   ├── services/        # API client and services
│   ├── types/           # TypeScript type definitions
│   └── utils/           # Utility functions
└── public/              # Static assets
```

### Backend Structure
```
src/
├── controllers/         # HTTP request handlers
├── middleware/         # Express middleware
├── routes/             # Route definitions
├── services/           # Business logic
├── types/              # Zod schemas and TypeScript types
└── __tests__/          # Test files
```

## 🔒 Security Features

- **Password Security** - Bcrypt hashing with 10 salt rounds
- **JWT Authentication** - Configurable token expiration
- **Input Validation** - Zod schemas prevent malformed data
- **CORS Protection** - Configurable cross-origin requests
- **Security Headers** - Helmet middleware
- **User Isolation** - Tasks scoped to authenticated users
- **XSS Protection** - Content Security Policy headers
- **SQL Injection Prevention** - Prisma ORM parameterized queries

## 🚀 Production Deployment

### Build for Production
```bash
npm run build:full      # Build both frontend and backend
```

### Environment Variables
Set these for production:
```bash
NODE_ENV=production
DATABASE_URL="your-production-database-url"
JWT_SECRET="your-production-jwt-secret"
PORT=8000
```

### Deployment Options

1. **Traditional Server** - Deploy built files to any Node.js hosting
2. **Container** - Use provided Dockerfile for containerized deployment  
3. **Serverless** - Deploy API as serverless functions
4. **Static Frontend** - Deploy React build to CDN (Vercel, Netlify)

## 📱 UI Features

### Dashboard
- Task statistics (total, pending, completed)
- Quick task creation form
- Filter and sort controls
- Responsive grid layout

### Task Management
- Inline editing with forms
- Due date picker with datetime support
- Completion toggle with visual feedback
- Delete confirmation dialogs
- Overdue task highlighting

### Authentication
- Clean login/register forms
- Client-side and server-side validation
- Automatic token management
- Protected route handling

## 🔍 Example Usage

Complete workflow example:

```bash
# 1. Start the application
npm run dev:full

# 2. Open browser to http://localhost:3000
# 3. Register a new account
# 4. Create your first task
# 5. Manage tasks through the UI

# Or use the API directly:
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'
```

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Run tests (`npm test`)  
4. Test the full stack (`npm run dev:full`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

---

**Built with ❤️ using Node.js, TypeScript, Express, Prisma, PostgreSQL, React, and TailwindCSS**