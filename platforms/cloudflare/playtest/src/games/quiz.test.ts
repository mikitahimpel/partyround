import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { inject } from "vitest";
import { apiAs, signUpHost } from "../front-desk";
import { playtestLayer } from "../table";
import { playQuiz } from "./quiz";

const apiUrl = inject("apiUrl");
const layer = playtestLayer({ apiUrl, webOrigin: apiUrl });

describe("Quiz on the local Worker", () => {
  it.live("plays a pack to the final scores, with a guest dropping out and back", () =>
    Effect.gen(function* () {
      const host = yield* signUpHost("Hana");
      const played = yield* Effect.scoped(playQuiz(host));
      const api = yield* apiAs(host.token);
      const room = yield* api.rooms.get({ params: { code: played.roomCode } });
      expect(room.status).toBe("archived");
      const packs = yield* api.library.listPacks({ query: { gameId: "quiz" } });
      expect(packs.filter((pack) => pack.ownerId === host.userId)).toEqual([]);
    }).pipe(Effect.scoped, Effect.provide(layer)),
  );
});
