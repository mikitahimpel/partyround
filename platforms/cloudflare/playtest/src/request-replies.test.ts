import { describe, expect, it } from "@effect/vitest";
import { Effect, Exit } from "effect";
import { inject } from "vitest";
import { Quiz } from "@partyround/game-quiz";
import { openRoom, signUpHost } from "./front-desk";
import { failWith } from "./playtest-failed";
import { gather, playtestLayer } from "./table";

const apiUrl = inject("apiUrl");
const layer = playtestLayer({ apiUrl, webOrigin: apiUrl });

// Enough rounds that, without request ids, some refusal lands behind another player's broadcast.
const ROUNDS = 25;

describe("Request replies on a busy table", () => {
  it.live("reports every refused move as refused while others' moves broadcast", () =>
    Effect.gen(function* () {
      const host = yield* signUpHost("Hana");
      const room = yield* openRoom(host, {
        name: "Busy lobby",
        mode: "quiz",
        settings: { maxPlayers: 6 },
      });
      const table = yield* gather(Quiz, host, room, ["Ari", "Bo", "Cy"]);
      const [ari, bo, cy] = table.guests;
      if (ari === undefined || bo === undefined || cy === undefined) {
        return yield* failWith("three guests should be seated");
      }

      // Bo and Cy toggle Ready, so every phone keeps receiving snapshots of their moves, while
      // Ari, who is not the host, presses Start: the room refuses each press with NotHost.
      const toggle = (ready: boolean) =>
        ({ _tag: "Room", command: { _tag: ready ? "Ready" : "Unready" } }) as const;
      const busy = Effect.forEach(
        Array.from({ length: ROUNDS }, (_, round) => round % 2 === 0),
        (ready) => Effect.all([bo.send(toggle(ready)), cy.send(toggle(ready))], { concurrency: 2 }),
        { discard: true },
      );
      const start = { _tag: "Room", command: { _tag: "Start" } } as const;
      const presses = Effect.forEach(Array.from({ length: ROUNDS }), () =>
        Effect.exit(ari.send(start)),
      );
      const [outcomes] = yield* Effect.all([presses, busy], { concurrency: 2 });

      const accepted = outcomes.filter(Exit.isSuccess).length;
      expect(accepted).toBe(0);
      const reasons = outcomes.map((outcome) =>
        Exit.isFailure(outcome) ? JSON.stringify(outcome.cause) : "accepted",
      );
      expect(reasons.every((reason) => reason.includes("NotHost"))).toBe(true);
    }).pipe(Effect.scoped, Effect.provide(layer)),
  );
});
