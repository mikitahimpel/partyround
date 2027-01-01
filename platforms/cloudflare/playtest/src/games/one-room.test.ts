import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { inject } from "vitest";
import { signUpHost } from "../front-desk";
import { playtestLayer } from "../table";
import { playOneRoom } from "./one-room";

const apiUrl = inject("apiUrl");
const layer = playtestLayer({ apiUrl, webOrigin: apiUrl });

describe("One room on the local Worker", () => {
  it.live("plays every game in a row with phones, an old TV and a new one", () =>
    Effect.gen(function* () {
      const host = yield* signUpHost("Rhea");
      const played = yield* playOneRoom(host);
      expect(played.roomCode).not.toBe("");
    }).pipe(Effect.scoped, Effect.provide(layer)),
  );
});
