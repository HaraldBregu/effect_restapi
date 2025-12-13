import { HttpRouter, HttpServer, HttpServerResponse } from "@effect/platform"
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node"
import { Effect, Layer } from "effect"
import { createServer } from "node:http"

import { AuthRoutes } from "./routes/AuthRoutes.js"
import { UserRoutes } from "./routes/UserRoutes.js"
import { WeatherRoutes } from "./routes/WeatherRoutes.js"
import { UserService, UserServiceLive } from "./services/UserService.js"
import { AuthService, AuthServiceLive } from "./services/AuthService.js"
import { WeatherService, WeatherServiceLive } from "./services/WeatherService.js"

const ApiRoutes = HttpRouter.empty.pipe(
  HttpRouter.get(
    "/health",
    HttpServerResponse.json({ status: "ok", timestamp: new Date().toISOString() })
  ),
  HttpRouter.mount("/api", AuthRoutes),
  HttpRouter.mount("/api", UserRoutes),
  HttpRouter.mount("/api", WeatherRoutes)
)

const ServerLive = NodeHttpServer.layer(createServer, { port: 3000 })

const MainLive = Layer.mergeAll(
  UserServiceLive,
  AuthServiceLive.pipe(Layer.provide(UserServiceLive)),
  WeatherServiceLive
)

const app = ApiRoutes.pipe(
  HttpServer.serve(),
  HttpServer.withLogAddress,
  Layer.provide(ServerLive),
  Layer.provide(MainLive)
)

Effect.runFork(Layer.launch(app))

console.log("Server starting on http://localhost:3000")
console.log("Available endpoints:")
console.log("  GET  /health                        - Health check")
console.log("  POST /api/auth/register             - Register new user")
console.log("  POST /api/auth/login                - Login")
console.log("  GET  /api/users                     - List users (auth required)")
console.log("  GET  /api/users/:id                 - Get user by ID (auth required)")
console.log("  GET  /api/users/me                  - Get current user (auth required)")
console.log("  POST /api/weather/predict           - Predict weather (body: {location})")
console.log("  GET  /api/weather/predict/:location - Predict weather for location")
