# AGENTS.md

## Build Commands
- `npm run build` - Compile TypeScript to dist/
- `npm run dev` - Development server with tsx hot reload
- `npm run typecheck` - Type checking without emitting files
- `npm start` - Run production build from dist/
- No test framework configured yet

## Code Style Guidelines

### Effect-TS Patterns
- Use `Effect.gen(function*())` for async operations, not async/await
- Create services with Interface + Context.Tag + Layer pattern
- Use `Layer.provide()` for dependency injection
- Compose with `.pipe()` for functional chaining

### Imports & Formatting
- Use ES modules with `.js` extensions for TypeScript imports
- Group imports: Effect libraries first, then local modules
- Import from `../models/`, `../services/`, `../routes/` consistently

### Types & Schemas
- Use `Schema.Struct()` for data validation with runtime type checking
- Create branded types for IDs (e.g., `UserId`)
- Separate internal models from response schemas
- Use strict TypeScript config with exactOptionalPropertyTypes

### Error Handling
- Create custom error classes with `_tag` property
- Use `Effect.catchTags()` for typed error handling
- Return meaningful error messages for API responses

### Naming Conventions
- PascalCase for classes, schemas, and services
- camelCase for functions and variables
- Prefix interfaces with `I` (e.g., `IUserService`)
- Use descriptive names for Effect operations

### File Structure
- `models/` - Schema definitions and types
- `services/` - Business logic with Effect patterns
- `routes/` - HTTP endpoints with authentication middleware
- Follow existing patterns when adding new features