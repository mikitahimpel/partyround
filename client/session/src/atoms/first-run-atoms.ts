import { Effect, Exit, Option } from "effect";
import { Reactivity } from "effect/reactivity";
import type { GameNight, Pack } from "@partyround/protocol-library";
import type { Room } from "@partyround/schema";
import { ApiClient } from "./api-client";
import { createdRoomAtom, ROOMS_KEY } from "./api-atoms";
import { NIGHTS_KEY, PACKS_KEY } from "./library-atoms";

// The New room form's default, so a room opened from a pack looks like one made by hand.
const PLAYED_PACK_SEATS = 8;

export interface PlayPackInput {
  readonly pack: Pack;
}

/**
 * Opens a room for the pack's game with the pack already loaded, so a host goes from a pack to
 * an invite in one tap. The room is remembered so its page opens without asking again.
 *
 * The two calls are one step for the host: when the pack cannot be loaded, the room just made
 * is archived, so the dashboard never keeps an empty room the host did not ask for.
 */
export const playPackAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* ({ pack }: PlayPackInput, get) {
    const client = yield* ApiClient;
    const createRoom = client.rooms.create({
      payload: { name: pack.title, mode: pack.gameId, settings: { maxPlayers: PLAYED_PACK_SEATS } },
    });
    const loadPack = (room: Room) =>
      client.library
        .loadPack({ params: { code: room.code }, payload: { packId: pack.id } })
        .pipe(Effect.as(room));
    // Archiving is best effort: the load's own error is the one the host needs to see.
    const archiveUnlessLoaded = (room: Room, exit: Exit.Exit<Room, unknown>) =>
      Exit.isSuccess(exit)
        ? Effect.void
        : client.rooms
            .update({ params: { code: room.code }, payload: { status: "archived" } })
            .pipe(Effect.ignore);
    const open = Effect.acquireUseRelease(createRoom, loadPack, archiveUnlessLoaded);
    const room: Room = yield* Reactivity.mutation(open, [ROOMS_KEY]);
    get.set(createdRoomAtom(room.code), Option.some(room));
    return room;
  }),
);

export interface ExampleNightInput {
  readonly title: string;
  /** The night's games in order, each with the pack it plays (a built-in one is fine). */
  readonly rounds: GameNight["rounds"];
}

/**
 * Creates a sample game night the host can change or delete like any night they made. The
 * server copies each built-in pack it plays into the Library, so packs refresh too.
 */
export const exampleNightAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* (input: ExampleNightInput) {
    const client = yield* ApiClient;
    const create = client.library.createNight({ payload: input });
    return yield* Reactivity.mutation(create, [PACKS_KEY, NIGHTS_KEY]);
  }),
);
