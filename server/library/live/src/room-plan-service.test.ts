import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Ref } from "effect";
import type { Room } from "@partyround/schema";
import type { RoomSetupRequest } from "@partyround/server-room-contract";
import {
  fakeRoomGateway,
  fakeRoomService,
  lobbyRoom,
  owner,
} from "@partyround/server-room-contract/testing";
import { imageServices } from "@partyround/server-images/testing";
import { memoryGameNightRepository, memoryPackRepository } from "./testing/library-fakes";
import { boardPack, fridayNight, quizPack, rolesPack } from "./testing/library-fixtures";
import { RoomPlanService } from "@partyround/server-library-contract";
import { GameNightServiceLive } from "./game-night-service";
import { PackServiceLive } from "./pack-service";
import { RoomPlanServiceLive } from "./room-plan-service";

// The fake room service hands every new room this code.
const CREATED_CODE = "NEW123";

type Call = { readonly action: "load" | "switch"; readonly request: RoomSetupRequest };

const setup = Effect.gen(function* () {
  const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
  const record = (action: Call["action"]) => (_code: string, request: RoomSetupRequest) =>
    Ref.update(calls, (all) => [...all, { action, request }]);
  const layer = RoomPlanServiceLive.pipe(
    Layer.provide(GameNightServiceLive),
    Layer.provideMerge(PackServiceLive),
    Layer.provide(memoryPackRepository([rolesPack, quizPack, boardPack])),
    Layer.provide(memoryGameNightRepository([fridayNight])),
    Layer.provide(imageServices()),
    Layer.provide(fakeRoomService([lobbyRoom, { ...lobbyRoom, code: CREATED_CODE }])),
    Layer.provide(fakeRoomGateway({ loadPack: record("load"), switchGame: record("switch") })),
  );
  return { calls, layer };
});

const withPlans = <A, E>(
  run: (
    plans: RoomPlanService["Service"],
    calls: Ref.Ref<ReadonlyArray<Call>>,
  ) => Effect.Effect<A, E>,
) =>
  Effect.gen(function* () {
    const { calls, layer } = yield* setup;
    return yield* RoomPlanService.use((plans) => run(plans, calls)).pipe(Effect.provide(layer));
  });

describe("RoomPlanService", () => {
  it.effect("starts a night in a room on its first game with the first pack loaded", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const room = yield* plans.start(owner.id, fridayNight.id);
        expect(room).toMatchObject({
          mode: "quiz",
          plan: { _tag: "Playing", index: 0 },
        });
        const [call] = yield* Ref.get(calls);
        expect(call).toMatchObject({ action: "load", request: { pack: { gameId: "quiz" } } });
      }),
    ),
  );

  it.effect("moves to the next game with its pack", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const started = yield* plans.start(owner.id, fridayNight.id);
        const room: Room = { ...lobbyRoom, plan: started.plan };
        const next = yield* plans.next(owner.id, room);
        expect(next).toMatchObject({ mode: "board", plan: { _tag: "Playing", index: 1 } });
        const last = (yield* Ref.get(calls)).at(-1);
        expect(last).toMatchObject({
          action: "switch",
          request: {
            opening: { mode: "board" },
            pack: { gameId: "board" },
            move: { leaving: 0, entering: 1 },
          },
        });
      }),
    ),
  );

  it.effect("steps back to the previous game, naming the game it leaves", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const started = yield* plans.start(owner.id, fridayNight.id);
        const second = yield* plans.next(owner.id, { ...lobbyRoom, plan: started.plan });
        const back = yield* plans.previous(owner.id, { ...lobbyRoom, plan: second.plan });
        expect(back).toMatchObject({ mode: "quiz", plan: { _tag: "Playing", index: 0 } });
        expect((yield* Ref.get(calls)).at(-1)).toMatchObject({
          action: "switch",
          request: { opening: { mode: "quiz" }, move: { leaving: 1, entering: 0 } },
        });
        const first = yield* Effect.flip(
          plans.previous(owner.id, { ...lobbyRoom, plan: back.plan }),
        );
        expect(first._tag).toBe("LibraryRejectedError");
      }),
    ),
  );

  it.effect("reopens a finished night on its last game without switching", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const started = yield* plans.start(owner.id, fridayNight.id);
        let room: Room = { ...lobbyRoom, plan: started.plan };
        for (let step = 0; step < 3; step++)
          room = { ...lobbyRoom, plan: (yield* plans.next(owner.id, room)).plan };
        const switches = (yield* Ref.get(calls)).length;
        const reopened = yield* plans.previous(owner.id, room);
        expect(reopened.plan).toMatchObject({ _tag: "Playing", index: 2 });
        expect(yield* Ref.get(calls)).toHaveLength(switches);
      }),
    ),
  );

  it.effect("finishes after the last game without switching", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const started = yield* plans.start(owner.id, fridayNight.id);
        let room: Room = { ...lobbyRoom, plan: started.plan };
        for (let step = 0; step < 3; step++)
          room = { ...lobbyRoom, plan: (yield* plans.next(owner.id, room)).plan };
        expect(room.plan?._tag).toBe("Finished");
        expect((yield* Ref.get(calls)).filter((call) => call.action === "switch")).toHaveLength(2);
        const over = yield* Effect.flip(plans.next(owner.id, room));
        expect(over.message).toBe("The game night is over");
      }),
    ),
  );

  it.effect("names the loaded pack on the room, for the lobby", () =>
    withPlans((plans) =>
      Effect.gen(function* () {
        const room = yield* plans.start(owner.id, fridayNight.id);
        expect(room.settings.pack).toEqual({
          packId: quizPack.id,
          title: "Pub quiz",
          count: 1,
          unit: "questions",
          language: "en",
        });
      }),
    ),
  );

  it.effect("loads only a pack made for the room's game", () =>
    withPlans((plans) =>
      Effect.gen(function* () {
        yield* plans.loadPack(owner.id, lobbyRoom, quizPack.id);
        const wrong = yield* Effect.flip(plans.loadPack(owner.id, lobbyRoom, rolesPack.id));
        expect(wrong._tag).toBe("LibraryRejectedError");
      }),
    ),
  );

  it.effect("loads a quiz pack into a plain room as a topic grid when the host asks", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const round = { gameId: "quiz" as const, settings: { topicGrid: true } };
        yield* plans.loadPack(owner.id, lobbyRoom, quizPack.id, round);
        const [call] = yield* Ref.get(calls);
        expect(call).toMatchObject({ action: "load", request: { round } });
      }),
    ),
  );
});
