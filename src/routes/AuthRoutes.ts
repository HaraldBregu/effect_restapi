import { HttpRouter, HttpServerRequest, HttpServerResponse } from "@effect/platform"
import { Effect, Schema } from "effect"
import { AuthService } from "../services/AuthService.js"
import { CreateUserInput, LoginInput } from "../models/User.js"
import { UserAlreadyExistsError, InvalidCredentialsError } from "../services/UserService.js"

export const AuthRoutes = HttpRouter.empty.pipe(
  HttpRouter.post(
    "/auth/register",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest
      const body = yield* request.json
      const input = yield* Schema.decodeUnknown(CreateUserInput)(body)
      const authService = yield* AuthService
      const result = yield* authService.register(input)
      return yield* HttpServerResponse.json(result, { status: 201 })
    }).pipe(
      Effect.catchTags({
        UserAlreadyExistsError: (e) => HttpServerResponse.json({ error: e.message }, { status: 409 }),
        ParseError: () => HttpServerResponse.json({ error: "Invalid input" }, { status: 400 }),
        RequestError: () => HttpServerResponse.json({ error: "Request error" }, { status: 400 }),
        HttpBodyError: () => HttpServerResponse.json({ error: "Invalid body" }, { status: 400 }),
      })
    )
  ),
  HttpRouter.post(
    "/auth/login",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest
      const body = yield* request.json
      const input = yield* Schema.decodeUnknown(LoginInput)(body)
      const authService = yield* AuthService
      const result = yield* authService.login(input)
      return yield* HttpServerResponse.json(result)
    }).pipe(
      Effect.catchTags({
        InvalidCredentialsError: (e) => HttpServerResponse.json({ error: e.message }, { status: 401 }),
        ParseError: () => HttpServerResponse.json({ error: "Invalid input" }, { status: 400 }),
        RequestError: () => HttpServerResponse.json({ error: "Request error" }, { status: 400 }),
        HttpBodyError: () => HttpServerResponse.json({ error: "Invalid body" }, { status: 400 }),
      })
    )
  )
)
