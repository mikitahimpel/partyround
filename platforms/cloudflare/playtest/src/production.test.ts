import { describe, expect, it } from "@effect/vitest";
import { Config, Effect, Layer, Redacted } from "effect";
import { signInHost } from "./front-desk";
import { playQuiz } from "./games/quiz";
import { playtestLayer } from "./table";

// After a deploy: the Quiz playthrough against the live site, as its smoke host with three
// throwaway guests. The pack is deleted and the room archived afterwards (docs/operations.md).
const production = Effect.gen(function* () {
  const webUrl = yield* Config.String("PRODUCTION_WEB_URL");
  const webOrigin = new URL(webUrl).origin;
  return playtestLayer({ apiUrl: `${webOrigin}/api`, webOrigin });
});

const smokeHost = Effect.gen(function* () {
  const email = yield* Config.String("SMOKE_HOST_EMAIL");
  const password = yield* Config.Redacted("SMOKE_HOST_PASSWORD");
  return yield* signInHost(email, Redacted.value(password));
});

describe("production", () => {
  it.live("plays a short quiz with throwaway guests and leaves nothing behind", () =>
    Effect.gen(function* () {
      const host = yield* smokeHost;
      const played = yield* playQuiz(host);
      expect(played.roomCode).not.toBe("");
    }).pipe(Effect.scoped, Effect.provide(Layer.unwrap(production))),
  );
});
