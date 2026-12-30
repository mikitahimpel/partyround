import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { inject } from "vitest";
import { signUpHost } from "../front-desk";
import { playtestLayer } from "../table";
import { playWhoAmI } from "./who-am-i";

const apiUrl = inject("apiUrl");
const layer = playtestLayer({ apiUrl, webOrigin: apiUrl });

describe("Who Am I on the local Worker", () => {
  it.live("writes every card and guesses them all, with a guest reloading mid-round", () =>
    Effect.gen(function* () {
      const host = yield* signUpHost("Hana");
      const played = yield* playWhoAmI(host);
      expect(played.roomCode).not.toBe("");
    }).pipe(Effect.scoped, Effect.provide(layer)),
  );
});
