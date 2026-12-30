import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { inject } from "vitest";
import { signUpHost } from "../front-desk";
import { playtestLayer } from "../table";
import { playBoard } from "./board";

const apiUrl = inject("apiUrl");
const layer = playtestLayer({ apiUrl, webOrigin: apiUrl });

describe("Board («Табло») on the local Worker", () => {
  it.live("plays both rounds and the final to the standings", () =>
    Effect.gen(function* () {
      const host = yield* signUpHost("Hana");
      const played = yield* playBoard(host);
      expect(played.roomCode).not.toBe("");
    }).pipe(Effect.scoped, Effect.provide(layer)),
  );
});
