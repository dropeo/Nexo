# Nexo Architecture

## Overview

Nexo is a full-stack web application for small team management with clients, tasks, and users.

```
┌─────────────────────────────────────────┐
│          Browser (React)                 │
└─────────────┬───────────────────────────┘
              │
        ┌─────▼──────┐
        │   nginx:80  │ (Static files + reverse proxy)
        └─────┬───────┘
              │
        ┌─────▼─────────────────────┐
        │  Spring Boot:8080 (/api)  │
        │  Java 17 + Spring Boot 3  │
        └─────┬───────────────────────┘
              │
        ┌─────▼──────────┐
        │  PostgreSQL    │
        │  (Database)    │
        └────────────────┘
```

## Key Architecture Decisions

**Single Origin:** nginx reverse-proxies `/api` to backend, eliminating CORS in production  
**JWT Auth:** Stateless authentication, tokens in localStorage  
**Role-Based Access:** Admin, Manager, User roles with permission checks  
**REST API:** Clean endpoints, no GraphQL complexity needed  
**Monolith:** Single deployment, easier to manage for small team

## Backend Structure

```
backend/
├── src/main/java/com/nexo/
│   ├── config/
│   │   ├── JwtConfig        # JWT configuration & token provider
│   │   ├── SecurityConfig   # Spring Security & CORS setup
│   │   └── DataInitializer  # Demo data seeding
│   │
│   ├── controller/
│   │   ├── AuthController      # Login/logout
│   │   ├── ClientController    # CRUD clients
│   │   ├── TaskController      # CRUD tasks
│   │   └── UserController      # Manage users (admin only)
│   │
│   ├── service/
│   │   ├── AuthService         # Authentication logic
│   │   ├── ClientService       # Client business rules
│   │   ├── TaskService         # Task logic + permissions
│   │   └── UserService         # User management
│   │
│   ├── entity/                 # JPA entities
│   │   ├── Client
│   │   ├── Task
│   │   ├── User
│   │   └── Role
│   │
│   └── repository/             # Spring Data JPA repositories
│       ├── ClientRepository
│       ├── TaskRepository
│       └── UserRepository
│
└── pom.xml (Spring Boot 3.5, PostgreSQL driver, jjwt)
```

## Frontend Structure

```
frontend/
├── src/
│   ├── components/             # Reusable UI components
│   │   ├── Button
│   │   ├── Modal
│   │   ├── Table
│   │   └── Form
│   │
│   ├── pages/                  # Route pages
│   │   ├── LoginPage
│   │   ├── DashboardPage
│   │   ├── TasksPage
│   │   ├── ClientsPage
│   │   └── UsersPage
│   │
│   ├── api/
│   │   └── client.ts           # API calls (fetch-based)
│   │
│   ├── types/
│   │   └── index.ts            # TypeScript interfaces
│   │
│   └── styles/
│       └── global.css          # Custom CSS (no UI library)
│
└── package.json (React 18, Vite, TypeScript)
```

## Data Model

**Users:** Admin, Manager, Collaborator roles  
**Clients:** Name, NIF (unique), email, city, phone  
**Tasks:** Title, description, client, assignee, priority, deadline, state (To Do / Doing / Done)

**Relationships:**
- User → Tasks (one-to-many)
- Client → Tasks (one-to-many)
- Delete cascading: Client deleted → Tasks deleted

## Security

**Authentication:**
- POST `/api/auth/login` → JWT token
- Token stored in localStorage
- Sent as `Authorization: Bearer <token>` header

**Authorization:**
- Role-based: Admin > Manager > User
- Task ownership: Can edit own tasks or any if Manager+
- Client management: Managers only
- User management: Admins only

**Password Security:**
- BCrypt hashing (Spring Security default)
- Minimum length: 8 characters

## Performance

**Database Queries:**
- Eager loading for client/user relationships
- Indexes on `nif`, `email`, `created_date`

**Frontend Caching:**
- LocalStorage for user preferences
- In-memory client cache (refetch on mutation)

**Deployment:**
- Docker multi-stage build (smaller image)
- Non-root user for security

## Scalability Limits

- **Users:** 10k active users (single DB)
- **Clients:** 1M records
- **Tasks:** 10M+ records

For higher scale:
- Add database replication
- Implement caching layer (Redis)
- Break into microservices

## CI/CD Pipeline

```
Commit → GitHub Actions
  ├─ Lint (backend: Checkstyle, frontend: ESLint)
  ├─ Test (backend: JUnit, frontend: Jest)
  ├─ Build (Docker image)
  ├─ Docker Compose test
  └─ Push to registry (optional)
```
