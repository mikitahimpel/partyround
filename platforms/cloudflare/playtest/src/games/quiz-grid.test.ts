import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { inject } from "vitest";
import { signUpHost } from "../front-desk";
import { playtestLayer } from "../table";
import { playQuizGrid } from "./quiz-grid";

const apiUrl = inject("apiUrl");
const layer = playtestLayer({ apiUrl, webOrigin: apiUrl });

describe("Topic grid («Сетка тем») on the local Worker", () => {
  it.live("plays a game night's grid round, picks in turn, to the final scores", () =>
    Effect.gen(function* () {
      const host = yield* signUpHost("Hana");
      const played = yield* playQuizGrid(host);
      expect(played.roomCode).not.toBe("");
    }).pipe(Effect.scoped, Effect.provide(layer)),
  );
});
