# Effect REST API

A REST API built with [Effect](https://effect.website/) - a powerful TypeScript library for building type-safe, composable applications.

## Overview

This project demonstrates how to build a production-ready REST API using Effect's ecosystem:

- **@effect/platform** - HTTP server and routing
- **@effect/platform-node** - Node.js runtime integration
- **effect** - Core library for functional programming patterns

## Project Structure

```
src/
├── index.ts              # Application entry point & server setup
├── models/
│   └── User.ts           # Schema definitions with validation
├── services/
│   ├── UserService.ts    # User management with in-memory storage
│   └── AuthService.ts    # Authentication with JWT-like tokens
└── routes/
    ├── UserRoutes.ts     # Protected user endpoints
    └── AuthRoutes.ts     # Registration and login endpoints
```

## Effect Library Usage

### 1. Schema Validation

Effect's Schema module provides runtime validation with type inference:

```typescript
import { Schema } from "effect"

export const User = Schema.Struct({
  id: UserId,
  email: Schema.String.pipe(Schema.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)),
  username: Schema.String.pipe(Schema.minLength(3), Schema.maxLength(50)),
  passwordHash: Schema.String,
  createdAt: Schema.DateFromString,
})
```

### 2. Service Layer with Context & Layer

Services are defined using Effect's dependency injection system:

```typescript
import { Effect, Context, Layer } from "effect"

// Define service interface
export interface IUserService {
  readonly findById: (id: string) => Effect.Effect<User, UserNotFoundError>
  readonly create: (input: CreateUserInput) => Effect.Effect<User, UserAlreadyExistsError>
}

// Create service tag
export class UserService extends Context.Tag("UserService")<
  UserService,
  IUserService
>() {}

// Implement service with Layer
export const UserServiceLive = Layer.effect(
  UserService,
  Effect.gen(function* () {
    const usersRef = yield* Ref.make(HashMap.empty<string, User>())
    return {
      findById: (id) => /* implementation */,
      create: (input) => /* implementation */,
    }
  })
)
```

### 3. Effect Generators for Async Operations

Effect's generator syntax provides clean async/await-like code with full type safety:

```typescript
Effect.gen(function* () {
  const userService = yield* UserService
  const user = yield* userService.findById(id)
  return yield* HttpServerResponse.json(toUserResponse(user))
})
```

### 4. HTTP Routing with @effect/platform

Routes are composed using functional patterns:

```typescript
import { HttpRouter, HttpServerResponse } from "@effect/platform"

const ApiRoutes = HttpRouter.empty.pipe(
  HttpRouter.get("/health", HttpServerResponse.json({ status: "ok" })),
  HttpRouter.mount("/api", AuthRoutes),
  HttpRouter.mount("/api", UserRoutes)
)
```

### 5. Typed Error Handling

Errors are handled declaratively with full type inference:

```typescript
Effect.catchTags({
  InvalidCredentialsError: (e) => HttpServerResponse.json({ error: e.message }, { status: 401 }),
  UserNotFoundError: (e) => HttpServerResponse.json({ error: e.message }, { status: 404 }),
})
```

### 6. Layer Composition for Dependency Injection

Services are composed and provided to the application:

```typescript
const MainLive = Layer.mergeAll(
  UserServiceLive,
  AuthServiceLive.pipe(Layer.provide(UserServiceLive))
)

const app = ApiRoutes.pipe(
  HttpServer.serve(),
  Layer.provide(ServerLive),
  Layer.provide(MainLive)
)

Effect.runFork(Layer.launch(app))
```

## API Endpoints

| Method | Endpoint           | Description                  | Auth Required |
|--------|-------------------|------------------------------|---------------|
| GET    | /health           | Health check                 | No            |
| POST   | /api/auth/register| Register new user            | No            |
| POST   | /api/auth/login   | Login                        | No            |
| GET    | /api/users        | List all users               | Yes           |
| GET    | /api/users/:id    | Get user by ID               | Yes           |
| GET    | /api/users/me     | Get current authenticated user| Yes           |

## Getting Started

### Install dependencies

```bash
npm install
```

### Run in development mode

```bash
npm run dev
```

### Build and run in production

```bash
npm run build
npm start
```

### Type checking

```bash
npm run typecheck
```

## Example Requests

### Register a new user

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "username": "testuser", "password": "password123"}'
```

### Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

### Access protected endpoint

```bash
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer <your-token>"
```

## Key Benefits of Using Effect

1. **Type Safety** - Full type inference for errors, dependencies, and return values
2. **Composability** - Services and effects compose cleanly using pipes and layers
3. **Testability** - Dependency injection makes unit testing straightforward
4. **Error Handling** - Typed errors with exhaustive handling
5. **Resource Management** - Automatic cleanup and lifecycle management
6. **Concurrency** - Built-in primitives for concurrent operations

## License

ISC
