import { Schema } from "effect"

export const User = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.NullOr(Schema.String),
  isGuest: Schema.Boolean,
})
export type User = typeof User.Type

export const GetUsers = {
  path: "/api/users" as const,
  method: "GET" as const,
  request: Schema.Struct({ ids: Schema.Array(Schema.String) }),
  response: Schema.Array(User),
}
