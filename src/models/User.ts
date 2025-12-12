import { Schema } from "effect"

export const UserId = Schema.String.pipe(Schema.brand("UserId"))
export type UserId = typeof UserId.Type

export const User = Schema.Struct({
  id: UserId,
  email: Schema.String.pipe(Schema.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)),
  username: Schema.String.pipe(Schema.minLength(3), Schema.maxLength(50)),
  passwordHash: Schema.String,
  createdAt: Schema.DateFromString,
})
export type User = typeof User.Type

export const CreateUserInput = Schema.Struct({
  email: Schema.String.pipe(Schema.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)),
  username: Schema.String.pipe(Schema.minLength(3), Schema.maxLength(50)),
  password: Schema.String.pipe(Schema.minLength(8)),
})
export type CreateUserInput = typeof CreateUserInput.Type

export const LoginInput = Schema.Struct({
  email: Schema.String,
  password: Schema.String,
})
export type LoginInput = typeof LoginInput.Type

export const UserResponse = Schema.Struct({
  id: Schema.String,
  email: Schema.String,
  username: Schema.String,
  createdAt: Schema.String,
})
export type UserResponse = typeof UserResponse.Type

export const AuthResponse = Schema.Struct({
  token: Schema.String,
  user: UserResponse,
})
export type AuthResponse = typeof AuthResponse.Type
