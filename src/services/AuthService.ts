import { Effect, Context, Layer } from "effect"
import * as crypto from "node:crypto"
import {
  UserService,
  UserNotFoundError,
  UserAlreadyExistsError,
  InvalidCredentialsError,
  toUserResponse,
} from "./UserService.js"
import { CreateUserInput, LoginInput, AuthResponse } from "../models/User.js"

export interface IAuthService {
  readonly register: (input: CreateUserInput) => Effect.Effect<AuthResponse, UserAlreadyExistsError>
  readonly login: (input: LoginInput) => Effect.Effect<AuthResponse, InvalidCredentialsError>
  readonly validateToken: (token: string) => Effect.Effect<string, InvalidCredentialsError>
}

export class AuthService extends Context.Tag("AuthService")<
  AuthService,
  IAuthService
>() {}

const generateToken = (userId: string): string => {
  const payload = JSON.stringify({ userId, exp: Date.now() + 24 * 60 * 60 * 1000 })
  const encoded = Buffer.from(payload).toString("base64")
  const signature = crypto.createHmac("sha256", "secret-key").update(encoded).digest("hex")
  return `${encoded}.${signature}`
}

const verifyToken = (token: string): Effect.Effect<string, InvalidCredentialsError> =>
  Effect.gen(function* () {
    const parts = token.split(".")
    if (parts.length !== 2) {
      return yield* Effect.fail(new InvalidCredentialsError("Invalid token format"))
    }
    const [encoded, signature] = parts
    if (!encoded || !signature) {
      return yield* Effect.fail(new InvalidCredentialsError("Invalid token format"))
    }
    const expectedSignature = crypto.createHmac("sha256", "secret-key").update(encoded).digest("hex")
    if (signature !== expectedSignature) {
      return yield* Effect.fail(new InvalidCredentialsError("Invalid token signature"))
    }
    try {
      const payload = JSON.parse(Buffer.from(encoded, "base64").toString()) as {
        userId: string
        exp: number
      }
      if (payload.exp < Date.now()) {
        return yield* Effect.fail(new InvalidCredentialsError("Token expired"))
      }
      return payload.userId
    } catch {
      return yield* Effect.fail(new InvalidCredentialsError("Invalid token payload"))
    }
  })

export const AuthServiceLive = Layer.effect(
  AuthService,
  Effect.gen(function* () {
    const userService = yield* UserService

    return {
      register: (input: CreateUserInput) =>
        Effect.gen(function* () {
          const user = yield* userService.create(input)
          const token = generateToken(user.id)
          return {
            token,
            user: toUserResponse(user),
          }
        }),

      login: (input: LoginInput) =>
        Effect.gen(function* () {
          const user = yield* userService.findByEmail(input.email).pipe(
            Effect.mapError(() => new InvalidCredentialsError("Invalid email or password"))
          )
          const isValid = yield* userService.verifyPassword(user, input.password)
          if (!isValid) {
            return yield* Effect.fail(new InvalidCredentialsError("Invalid email or password"))
          }
          const token = generateToken(user.id)
          return {
            token,
            user: toUserResponse(user),
          }
        }),

      validateToken: verifyToken,
    }
  })
)
