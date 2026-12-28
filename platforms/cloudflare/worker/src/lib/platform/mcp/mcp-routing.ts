import { Option, Result, Schema } from "effect";
import { Base64Url } from "effect/encoding";

const BEARER = /^Bearer ([^\s]+)$/i;
const JWT_PAYLOAD_INDEX = 1;

const SubjectClaim = Schema.fromJsonString(
  Schema.Struct({ sub: Schema.String.check(Schema.isNonEmpty()) }),
);
const decodeSubject = Schema.decodeUnknownOption(SubjectClaim);

/**
 * The `sub` claim of a request's bearer JWT, read without verifying it. It only picks the user's
 * MCP Durable Object, which verifies the token itself: a forged subject reaches that user's
 * instance and is refused there.
 */
export const unverifiedSubject = (request: Request): Option.Option<string> => {
  const token = BEARER.exec(request.headers.get("authorization") ?? "")?.[1];
  const payload = token?.split(".")[JWT_PAYLOAD_INDEX];
  if (payload === undefined) return Option.none();
  const json = Result.getOrUndefined(Base64Url.decodeString(payload));
  if (json === undefined) return Option.none();
  return Option.map(decodeSubject(json), (claims) => claims.sub);
};
