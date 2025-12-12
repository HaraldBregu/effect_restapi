import { HttpRouter, HttpServerRequest, HttpServerResponse } from "@effect/platform"
import { Effect } from "effect"
import { UserService, UserNotFoundError, InvalidCredentialsError, toUserResponse } from "../services/UserService.js"
import { AuthService } from "../services/AuthService.js"

const extractBearerToken = (authHeader: string | undefined): Effect.Effect<string, InvalidCredentialsError> => {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return Effect.fail(new InvalidCredentialsError("Missing or invalid authorization header"))
  }
  return Effect.succeed(authHeader.slice(7))
}

const withAuth = <A, E>(
  handler: (userId: string) => Effect.Effect<A, E, UserService | AuthService>
): Effect.Effect<A, E | InvalidCredentialsError, UserService | AuthService | HttpServerRequest.HttpServerRequest> =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest
    const authHeader = request.headers["authorization"]
    const token = yield* extractBearerToken(authHeader)
    const authService = yield* AuthService
    const userId = yield* authService.validateToken(token)
    return yield* handler(userId)
  })

export const UserRoutes = HttpRouter.empty.pipe(
  HttpRouter.get(
    "/users",
    Effect.gen(function* () {
      return yield* withAuth(() =>
        Effect.gen(function* () {
          const userService = yield* UserService
          const users = yield* userService.list()
          return yield* HttpServerResponse.json(users.map(toUserResponse))
        })
      )
    }).pipe(
      Effect.catchTags({
        InvalidCredentialsError: (e) => HttpServerResponse.json({ error: e.message }, { status: 401 }),
      })
    )
  ),
  HttpRouter.get(
    "/users/:id",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest
      const url = new URL(request.url, "http://localhost")
      const pathParts = url.pathname.split("/")
      const id = pathParts[pathParts.length - 1]

      return yield* withAuth(() =>
        Effect.gen(function* () {
          const userService = yield* UserService
          const user = yield* userService.findById(id ?? "")
          return yield* HttpServerResponse.json(toUserResponse(user))
        })
      )
    }).pipe(
      Effect.catchTags({
        InvalidCredentialsError: (e) => HttpServerResponse.json({ error: e.message }, { status: 401 }),
        UserNotFoundError: (e) => HttpServerResponse.json({ error: e.message }, { status: 404 }),
      })
    )
  ),
  HttpRouter.get(
    "/users/me",
    Effect.gen(function* () {
      return yield* withAuth((userId) =>
        Effect.gen(function* () {
          const userService = yield* UserService
          const user = yield* userService.findById(userId)
          return yield* HttpServerResponse.json(toUserResponse(user))
        })
      )
    }).pipe(
      Effect.catchTags({
        InvalidCredentialsError: (e) => HttpServerResponse.json({ error: e.message }, { status: 401 }),
        UserNotFoundError: (e) => HttpServerResponse.json({ error: e.message }, { status: 404 }),
      })
    )
  )
)
