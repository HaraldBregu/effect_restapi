# Effect REST API

A REST API built with [Effect](https://effect.website/) - a powerful TypeScript library for building type-safe, composable applications. Includes AI-powered weather prediction using LangChain and LangGraph.

## Overview

This project demonstrates how to build a production-ready REST API using Effect's ecosystem:

- **@effect/platform** - HTTP server and routing
- **@effect/platform-node** - Node.js runtime integration
- **effect** - Core library for functional programming patterns
- **LangChain/LangGraph** - AI-powered weather prediction with OpenAI

## Project Structure

```
src/
├── index.ts              # Application entry point & server setup
├── models/
│   └── User.ts           # Schema definitions with validation
├── services/
│   ├── UserService.ts    # User management with in-memory storage
│   ├── AuthService.ts    # Authentication with JWT-like tokens
│   └── WeatherService.ts # AI weather prediction with LangGraph
└── routes/
    ├── UserRoutes.ts     # Protected user endpoints
    ├── AuthRoutes.ts     # Registration and login endpoints
    └── WeatherRoutes.ts  # Weather prediction endpoints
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

| Method | Endpoint                    | Description                    | Auth Required |
|--------|-----------------------------|--------------------------------|---------------|
| GET    | /health                     | Health check                   | No            |
| POST   | /api/auth/register          | Register new user              | No            |
| POST   | /api/auth/login             | Login                          | No            |
| GET    | /api/users                  | List all users                 | Yes           |
| GET    | /api/users/:id              | Get user by ID                 | Yes           |
| GET    | /api/users/me               | Get current authenticated user | Yes           |
| POST   | /api/weather/predict        | Predict weather (body: {location}) | No        |
| GET    | /api/weather/predict/:location | Predict weather for location | No            |

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- Docker (optional, for containerized deployment)
- OpenAI API key (for weather prediction feature)

### Environment Variables

Create a `.env` file in the root directory:

```bash
OPENAI_API_KEY=your_openai_api_key_here
```

### Install dependencies

```bash
npm install
```

### Run in development mode

```bash
export OPENAI_API_KEY=your_key_here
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

## Docker

### Build and run with Docker

```bash
# Build the image
docker build -t effect-restapi .

# Run the container
docker run -p 3000:3000 -e OPENAI_API_KEY=your_key_here effect-restapi
```

### Using Docker Compose

```bash
# Create .env file with OPENAI_API_KEY
echo "OPENAI_API_KEY=your_key_here" > .env

# Start the service
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the service
docker-compose down
```

## Deployment

### Deploy to a Cloud VM (AWS EC2, DigitalOcean, etc.)

1. **SSH into your server** and install Docker:
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   sudo usermod -aG docker $USER
   ```

2. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd effect_restapi
   ```

3. **Create environment file**:
   ```bash
   echo "OPENAI_API_KEY=your_key_here" > .env
   ```

4. **Build and run**:
   ```bash
   docker-compose up -d
   ```

5. **Configure firewall** to allow port 3000 (or use a reverse proxy).

### Deploy to Railway

1. Connect your GitHub repository to [Railway](https://railway.app)
2. Add environment variable: `OPENAI_API_KEY`
3. Railway will auto-detect the Dockerfile and deploy

### Deploy to Fly.io

1. **Install Fly CLI** and authenticate:
   ```bash
   curl -L https://fly.io/install.sh | sh
   fly auth login
   ```

2. **Launch the app**:
   ```bash
   fly launch
   ```

3. **Set secrets**:
   ```bash
   fly secrets set OPENAI_API_KEY=your_key_here
   ```

4. **Deploy**:
   ```bash
   fly deploy
   ```

### Deploy to AWS ECS / Google Cloud Run

1. **Build and push Docker image**:
   ```bash
   # AWS ECR
   aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <account>.dkr.ecr.<region>.amazonaws.com
   docker build -t effect-restapi .
   docker tag effect-restapi:latest <account>.dkr.ecr.<region>.amazonaws.com/effect-restapi:latest
   docker push <account>.dkr.ecr.<region>.amazonaws.com/effect-restapi:latest

   # Google Cloud
   gcloud auth configure-docker
   docker build -t gcr.io/<project>/effect-restapi .
   docker push gcr.io/<project>/effect-restapi
   ```

2. **Create service** with your cloud provider's console or CLI, setting `OPENAI_API_KEY` as an environment variable.

### Deploy to Hetzner Cloud

1. **Create a Hetzner Cloud server**:
   - Go to [Hetzner Cloud Console](https://console.hetzner.cloud)
   - Create a new project and add a server (CX11 or higher recommended)
   - Select Ubuntu 22.04 as the OS
   - Add your SSH key for access

2. **SSH into your server**:
   ```bash
   ssh root@<your-server-ip>
   ```

3. **Install Docker**:
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sh get-docker.sh
   ```

4. **Install Docker Compose**:
   ```bash
   apt-get update
   apt-get install -y docker-compose-plugin
   ```

5. **Clone and deploy**:
   ```bash
   git clone <your-repo-url>
   cd effect_restapi
   echo "OPENAI_API_KEY=your_key_here" > .env
   docker compose up -d
   ```

6. **Set up firewall** (using Hetzner's firewall or ufw):
   ```bash
   ufw allow 22/tcp
   ufw allow 80/tcp
   ufw allow 443/tcp
   ufw enable
   ```

7. **Optional: Set up Caddy as reverse proxy with automatic SSL**:
   ```bash
   apt-get install -y debian-keyring debian-archive-keyring apt-transport-https
   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list
   apt-get update
   apt-get install caddy

   # Create Caddyfile
   cat > /etc/caddy/Caddyfile << EOF
   your-domain.com {
       reverse_proxy localhost:3000
   }
   EOF

   systemctl restart caddy
   ```

8. **Using Hetzner CLI (hcloud)** for automation:
   ```bash
   # Install hcloud CLI
   brew install hcloud  # macOS
   # or download from https://github.com/hetznercloud/cli/releases

   # Create server
   hcloud server create --name effect-api --type cx11 --image ubuntu-22.04 --ssh-key your-key

   # Get server IP
   hcloud server ip effect-api
   ```

### Production Considerations

- Use a reverse proxy (nginx, Caddy) for SSL termination
- Set up proper logging and monitoring
- Use secrets management for API keys (AWS Secrets Manager, HashiCorp Vault)
- Configure health checks for load balancers
- Set up auto-scaling based on traffic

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

### Predict weather

```bash
# Using POST
curl -X POST http://localhost:3000/api/weather/predict \
  -H "Content-Type: application/json" \
  -d '{"location": "New York"}'

# Using GET
curl http://localhost:3000/api/weather/predict/London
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
