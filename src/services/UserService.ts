import { Effect, Context, Layer, Ref, HashMap } from "effect"
import { User, UserId, CreateUserInput, type UserResponse } from "../models/User.js"
import * as crypto from "node:crypto"

export class UserNotFoundError {
  readonly _tag = "UserNotFoundError"
  constructor(readonly message: string) {}
}

export class UserAlreadyExistsError {
  readonly _tag = "UserAlreadyExistsError"
  constructor(readonly message: string) {}
}

export class InvalidCredentialsError {
  readonly _tag = "InvalidCredentialsError"
  constructor(readonly message: string) {}
}

export interface IUserService {
  readonly findById: (id: string) => Effect.Effect<User, UserNotFoundError>
  readonly findByEmail: (email: string) => Effect.Effect<User, UserNotFoundError>
  readonly create: (input: CreateUserInput) => Effect.Effect<User, UserAlreadyExistsError>
  readonly list: () => Effect.Effect<ReadonlyArray<User>>
  readonly verifyPassword: (user: User, password: string) => Effect.Effect<boolean>
}

export class UserService extends Context.Tag("UserService")<
  UserService,
  IUserService
>() {}

const hashPassword = (password: string): string => {
  return crypto.createHash("sha256").update(password).digest("hex")
}

const generateId = (): UserId => {
  return crypto.randomUUID() as UserId
}

export const UserServiceLive = Layer.effect(
  UserService,
  Effect.gen(function* () {
    const usersRef = yield* Ref.make(HashMap.empty<string, User>())

    return {
      findById: (id: string) =>
        Effect.gen(function* () {
          const users = yield* Ref.get(usersRef)
          const user = HashMap.get(users, id)
          return yield* user.pipe(
            Effect.mapError(() => new UserNotFoundError(`User with id ${id} not found`))
          )
        }),

      findByEmail: (email: string) =>
        Effect.gen(function* () {
          const users = yield* Ref.get(usersRef)
          const usersList = Array.from(HashMap.values(users))
          const user = usersList.find((u) => u.email === email)
          if (!user) {
            return yield* Effect.fail(new UserNotFoundError(`User with email ${email} not found`))
          }
          return user
        }),

      create: (input: CreateUserInput) =>
        Effect.gen(function* () {
          const users = yield* Ref.get(usersRef)
          const usersList = Array.from(HashMap.values(users))
          const existing = usersList.find((u) => u.email === input.email)
          if (existing) {
            return yield* Effect.fail(
              new UserAlreadyExistsError(`User with email ${input.email} already exists`)
            )
          }

          const newUser: User = {
            id: generateId(),
            email: input.email,
            username: input.username,
            passwordHash: hashPassword(input.password),
            createdAt: new Date(),
          }

          yield* Ref.update(usersRef, (map) => HashMap.set(map, newUser.id, newUser))
          return newUser
        }),

      list: () =>
        Effect.gen(function* () {
          const users = yield* Ref.get(usersRef)
          return Array.from(HashMap.values(users))
        }),

      verifyPassword: (user: User, password: string) =>
        Effect.succeed(user.passwordHash === hashPassword(password)),
    }
  })
)

export const toUserResponse = (user: User): UserResponse => ({
  id: user.id,
  email: user.email,
  username: user.username,
  createdAt: user.createdAt.toISOString(),
})
