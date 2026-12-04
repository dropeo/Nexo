# Contributing to Nexo

## Development Setup

### Prerequisites
- Java 17+
- Node.js 18+
- Docker & Docker Compose
- Git

### Local Development

**Backend:**
```bash
cd backend
mvn clean install
mvn spring-boot:run
```

**Frontend (separate terminal):**
```bash
cd frontend
npm install
npm run dev
```

Runs on:
- Backend: http://localhost:8080/api
- Frontend: http://localhost:5173
- Database: localhost:5432

**Or with Docker:**
```bash
docker compose up --build
# App at http://localhost
```

## Development Workflow

### 1. Create Branch
```bash
git checkout -b feature/your-feature-name
```

Branch naming:
- `feature/`: New features
- `fix/`: Bug fixes
- `docs/`: Documentation
- `refactor/`: Refactoring

### 2. Code Style

**Backend:**
- Google Java Style Guide
- Run: `mvn checkstyle:check`
- Format: `mvn com.spotify.fmt:fmt-maven-plugin:format`

**Frontend:**
- ESLint configuration
- Run: `npm run lint`
- Fix: `npm run lint -- --fix`

### 3. Testing

**Backend:**
```bash
mvn test
mvn verify  # With integration tests
```

**Frontend:**
```bash
npm run test
npm run test:coverage
```

### 4. Commit Message Convention

```
<type>: <subject>

<body>
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `refactor`: Code refactoring
- `test`: Test additions
- `docs`: Documentation
- `ci`: CI/CD changes

Example:
```
feat: Add task drag-and-drop between states

- Implement React drag-and-drop handlers
- Update TaskController to handle state changes
- Add optimistic UI updates
- Include tests for drag interactions

Closes #42
```

### 5. Push & Create PR

```bash
git push origin feature/your-feature-name
```

PR should include:
- Clear description of changes
- Screenshots for UI changes
- Testing steps
- Closes #issue-number

## Code Review

Reviews check for:
- Functionality correctness
- Code style adherence
- Test coverage
- Performance implications
- Security issues

## Common Development Tasks

### Add a New API Endpoint

1. Create entity in `entity/`
2. Add repository extending `JpaRepository`
3. Add service with business logic
4. Add controller with endpoint
5. Add permission check in service
6. Add tests to `test/`
7. Update frontend API client

### Add a Frontend Page

1. Create component in `pages/`
2. Add route in `main.tsx`
3. Create API calls in `api/client.ts`
4. Style with CSS in `styles/`
5. Add tests

### Database Migration

1. Create new entity or modify existing
2. Spring Boot auto-creates schema on startup
3. For manual migrations, add SQL to `resources/`

## Testing Standards

- Unit tests for service logic
- Integration tests for controllers
- E2E tests for critical user flows
- Target: 80%+ coverage

```bash
# Backend coverage
mvn clean test jacoco:report
# Check: target/site/jacoco/index.html

# Frontend coverage
npm run test:coverage
# Check: coverage/lcov-report/index.html
```

## Questions?

- Check [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Read [README.md](README.md)
- Open an issue

## License

By contributing, you agree your code will be under MIT License.
