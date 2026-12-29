import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Option, Redacted } from "effect";
import { Database, DatabaseError } from "@partyround/server-db";
import { memoryDatabase } from "@partyround/server-db/testing";
import { AuthConfig } from "../../runtime/config";
import { PublicUrls } from "../../runtime/public-urls";
import { mailerUnavailable } from "../email/mailer";
import { AuthAdapter, AuthAdapterLive } from "./auth-adapter";

const AUTH = "https://partyround.day/api/auth";
const SETTLE_MS = 100;
const QUERY_METHODS = new Set(["select", "insert", "update", "delete", "run", "all", "get"]);

// The memory database, counting the queries made through its client.
const countingDatabase = (counter: { queries: number }) =>
  Layer.effect(
    Database,
    Effect.gen(function* () {
      const { client } = yield* Database;
      const counted = new Proxy(client, {
        get(target, property, receiver) {
          if (typeof property === "string" && QUERY_METHODS.has(property)) counter.queries += 1;
          return Reflect.get(target, property, receiver);
        },
      });
      return Database.of({
        client: counted,
        use: (run) =>
          Effect.tryPromise({
            try: async () => run(counted),
            catch: (cause) => new DatabaseError({ message: String(cause) }),
          }),
      });
    }),
  ).pipe(Layer.provide(Layer.suspend(memoryDatabase)));

const adapterWith = (counter: { queries: number }) =>
  AuthAdapterLive.pipe(
    Layer.provideMerge(PublicUrls.layer),
    Layer.provide(
      Layer.succeed(AuthConfig, {
        secret: Option.some(Redacted.make("auth-adapter-start-test-secret-32")),
        baseUrl: Option.some(AUTH),
        trustedOrigins: [],
        diagnosticToken: Option.none(),
        google: Option.none(),
      }),
    ),
    Layer.provide(countingDatabase(counter)),
    Layer.provide(mailerUnavailable),
  );

describe("AuthAdapterLive", () => {
  // better-auth's start reads D1; on Workers that read belongs to the request running it, and a
  // read started while building the layers for a request that never waits on better-auth is
  // dropped with that request, leaving every later auth request in the isolate hanging.
  it.effect("starts better-auth in the first request that uses it, not while being built", () => {
    const counter = { queries: 0 };
    return Effect.gen(function* () {
      const auth = yield* AuthAdapter;
      // Give a start already under way the time to reach the database.
      yield* Effect.promise(() => new Promise((resolve) => setTimeout(resolve, SETTLE_MS)));
      expect(counter.queries).toBe(0);

      const response = yield* Effect.promise(() => auth.handler(new Request(`${AUTH}/ok`)));

      expect(response.status).toBe(200);
      expect(counter.queries).toBeGreaterThan(0);
    }).pipe(Effect.provide(adapterWith(counter)));
  });
});
