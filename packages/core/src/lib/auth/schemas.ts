import {
  emailStringSchema,
  urlStringSchema,
} from "@workspace/core/http/schemas";
import { Schema } from "effect";

export const authLoginRequestSchema = Schema.Struct({
  expiresInMins: Schema.optionalKey(Schema.Finite),
  password: Schema.String.check(
    Schema.isMinLength(6, {
      message: "password must contain at least 6 characters",
    })
  ),
  username: Schema.String.check(
    Schema.isMinLength(3, {
      message: "username must contain at least 3 characters",
    })
  ),
});

export const userIdSchema = Schema.Finite.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand("UserId")
);

export type UserId = typeof userIdSchema.Type;

export const authLoginResponseSchema = Schema.Struct({
  accessToken: Schema.String,
  email: emailStringSchema,
  firstName: Schema.String,
  gender: Schema.Literals(["male", "female"]),
  id: userIdSchema,
  image: urlStringSchema,
  lastName: Schema.String,
  refreshToken: Schema.String,
  username: Schema.String,
});

export const authRefreshRequestSchema = Schema.Struct({
  expiresInMins: Schema.optionalKey(Schema.Finite),
  refreshToken: Schema.String,
});

export const authRefreshResponseSchema = Schema.Struct({
  accessToken: Schema.String,
  refreshToken: Schema.String,
});

export type AuthLoginRequestSchema = typeof authLoginRequestSchema.Type;

export type AuthLoginResponseSchema = typeof authLoginResponseSchema.Type;

export type AuthRefreshRequestSchema = typeof authRefreshRequestSchema.Type;

export type AuthRefreshResponseSchema = typeof authRefreshResponseSchema.Type;
