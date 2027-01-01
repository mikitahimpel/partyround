import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { inject } from "vitest";
import { signUpHost } from "../front-desk";
import { playtestLayer } from "../table";
import { playBoard, playBoardLastCell, playHostlessBoard } from "./board";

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

  it.live("reads the round's last cell out without a pick", () =>
    Effect.gen(function* () {
      const host = yield* signUpHost("Hedy");
      const played = yield* playBoardLastCell(host);
      expect(played.roomCode).not.toBe("");
    }).pipe(Effect.scoped, Effect.provide(layer)),
  );

  it.live("plays without a host: a typed exact answer, then a near miss the table votes on", () =>
    Effect.gen(function* () {
      const host = yield* signUpHost("Hedda");
      const played = yield* playHostlessBoard(host);
      expect(played.roomCode).not.toBe("");
    }).pipe(Effect.scoped, Effect.provide(layer)),
  );
});
