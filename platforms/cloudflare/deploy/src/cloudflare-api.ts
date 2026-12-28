// The few Cloudflare REST calls the image sweep needs: D1 queries and R2 listing and deletes.
import { Config, Effect, Redacted, Schema } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import type { StoredObject } from "./image-sweep.ts";

const API_BASE = "https://api.cloudflare.com/client/v4";
const REQUEST_TIMEOUT = "30 seconds";
const OBJECTS_PER_PAGE = 1000;
// R2 answers a delete of a missing key with this code; the object is gone either way.
const NO_SUCH_KEY = 10007;

export class CloudflareApiError extends Schema.TaggedError<CloudflareApiError>()(
  "CloudflareApiError",
  { message: Schema.String },
) {}

// Cloudflare wraps every answer the same way; `result` is decoded once `success` is known.
const Envelope = Schema.Struct({
  success: Schema.Boolean,
  errors: Schema.Array(Schema.Struct({ code: Schema.Number, message: Schema.String })),
  result: Schema.Unknown,
  result_info: Schema.optional(
    Schema.Struct({
      cursor: Schema.optional(Schema.String),
      is_truncated: Schema.optional(Schema.Boolean),
    }),
  ),
});

const D1Result = Schema.Array(
  Schema.Struct({
    results: Schema.Array(Schema.Record(Schema.String, Schema.Unknown)),
    meta: Schema.Struct({ changes: Schema.optional(Schema.Number) }),
  }),
);
const D1Databases = Schema.Array(Schema.Struct({ uuid: Schema.String, name: Schema.String }));
const R2Buckets = Schema.Struct({ buckets: Schema.Array(Schema.Struct({ name: Schema.String })) });
const R2Objects = Schema.Array(
  Schema.Struct({ key: Schema.String, size: Schema.Number, last_modified: Schema.String }),
);

const failed = (what: string) => (error: { readonly message: string }) =>
  new CloudflareApiError({ message: `${what}: ${error.message}` });

/** A client for one account, from CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. */
export const makeCloudflareApi = Effect.gen(function* () {
  const token = yield* Config.Redacted("CLOUDFLARE_API_TOKEN");
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const client = yield* HttpClient.HttpClient;
  const accountUrl = (path: string) => `${API_BASE}/accounts/${accountId}${path}`;

  const send = (what: string, request: HttpClientRequest.HttpClientRequest) =>
    client.execute(request.pipe(HttpClientRequest.bearerToken(Redacted.value(token)))).pipe(
      Effect.flatMap((response) => response.json),
      Effect.flatMap(Schema.decodeUnknownEffect(Envelope)),
      Effect.timeout(REQUEST_TIMEOUT),
      Effect.mapError(failed(what)),
    );

  const call = Effect.fnUntraced(function* <A>(
    what: string,
    request: HttpClientRequest.HttpClientRequest,
    result: Schema.Codec<A, unknown>,
  ) {
    const envelope = yield* send(what, request);
    if (!envelope.success) {
      const message = envelope.errors.map((error) => error.message).join("; ");
      return yield* failed(what)({ message });
    }
    const decoded = yield* Schema.decodeUnknownEffect(result)(envelope.result).pipe(
      Effect.mapError(failed(what)),
    );
    return { result: decoded, info: envelope.result_info };
  });

  const findDatabase = Effect.fn("CloudflareApi.findDatabase")(function* (name: string) {
    const request = HttpClientRequest.get(accountUrl("/d1/database"), { urlParams: { name } });
    const { result } = yield* call("list D1 databases", request, D1Databases);
    const database = result.find((candidate) => candidate.name === name);
    if (database === undefined) return yield* failed("find D1 database")({ message: name });
    return database.uuid;
  });

  const query = Effect.fn("CloudflareApi.query")(function* (
    databaseId: string,
    sql: string,
    params: ReadonlyArray<string | number>,
  ) {
    const request = HttpClientRequest.post(accountUrl(`/d1/database/${databaseId}/query`)).pipe(
      HttpClientRequest.bodyJsonUnsafe({ sql, params }),
    );
    const { result } = yield* call("query D1", request, D1Result);
    const [first] = result;
    return { rows: first?.results ?? [], changes: first?.meta.changes ?? 0 };
  });

  const bucketNames = Effect.fn("CloudflareApi.bucketNames")(function* () {
    const { result } = yield* call(
      "list R2 buckets",
      HttpClientRequest.get(accountUrl("/r2/buckets")),
      R2Buckets,
    );
    return result.buckets.map((bucket) => bucket.name);
  });

  const listObjects = Effect.fn("CloudflareApi.listObjects")(function* (bucket: string) {
    const objects: Array<StoredObject> = [];
    let cursor: string | undefined;
    do {
      const urlParams = {
        per_page: String(OBJECTS_PER_PAGE),
        ...(cursor === undefined ? {} : { cursor }),
      };
      const request = HttpClientRequest.get(accountUrl(`/r2/buckets/${bucket}/objects`), {
        urlParams,
      });
      const page = yield* call("list R2 objects", request, R2Objects);
      for (const object of page.result) {
        objects.push({
          key: object.key,
          size: object.size,
          uploadedAt: Date.parse(object.last_modified),
        });
      }
      cursor = page.info?.is_truncated === true ? page.info.cursor : undefined;
    } while (cursor !== undefined);
    return objects;
  });

  const deleteObject = Effect.fn("CloudflareApi.deleteObject")(function* (
    bucket: string,
    key: string,
  ) {
    const path = `/r2/buckets/${bucket}/objects/${encodeURIComponent(key)}`;
    const envelope = yield* send("delete R2 object", HttpClientRequest.delete(accountUrl(path)));
    const gone = envelope.errors.every((error) => error.code === NO_SUCH_KEY);
    if (!envelope.success && !gone) {
      const message = envelope.errors.map((error) => error.message).join("; ");
      return yield* failed("delete R2 object")({ message });
    }
  });

  return { findDatabase, query, bucketNames, listObjects, deleteObject };
});

export type CloudflareApi = Effect.Success<typeof makeCloudflareApi>;
