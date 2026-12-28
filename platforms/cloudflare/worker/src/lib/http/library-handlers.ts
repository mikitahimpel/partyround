import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { contents } from "@partyround/games";
import { PartyRoundApi } from "@partyround/protocol";
import { type ApiError } from "@partyround/protocol-http";
import { type GameGuide } from "@partyround/protocol-library";
import { GameModeId } from "@partyround/schema";
import {
  GameNightService,
  PackService,
  RoomPlanService,
} from "@partyround/server-library-contract";
import { PackGenerator } from "@partyround/server-library";
import { RoomService } from "@partyround/server-room-contract";
import { toApiError, type DomainError } from "./api-errors";
import { requireOwnedRoom, requireRegisteredUser } from "./room-access";

const guides: ReadonlyArray<GameGuide> = GameModeId.literals.map((gameId) => ({
  gameId,
  authoringGuide: contents[gameId].authoringGuide,
}));

// Every library call acts for the signed-in, registered owner of the items it touches.
const asOwner = <A, E extends DomainError | ApiError, R>(
  run: (ownerId: string) => Effect.Effect<A, E, R>,
) =>
  requireRegisteredUser().pipe(
    Effect.flatMap((user) => run(user.id)),
    Effect.catch(toApiError),
  );

export const LibraryHandlersLive = HttpApiBuilder.group(PartyRoundApi, "library", (handlers) =>
  Effect.gen(function* () {
    const packs = yield* PackService;
    const nights = yield* GameNightService;
    const plans = yield* RoomPlanService;
    const generator = yield* PackGenerator;
    const rooms = yield* RoomService;

    const ownedRoom = (code: string) =>
      requireOwnedRoom(rooms, code).pipe(Effect.map(({ room }) => room));

    return handlers
      .handle("guides", () => Effect.succeed(guides))
      .handle("listPacks", ({ query }) => asOwner((owner) => packs.list(owner, query.gameId)))
      .handle("createPack", ({ payload }) => asOwner((owner) => packs.create(owner, payload)))
      .handle("generatePack", ({ payload }) =>
        asOwner((owner) => generator.generate(owner, payload)),
      )
      .handle("getPack", ({ params }) => asOwner((owner) => packs.get(owner, params.id)))
      .handle("updatePack", ({ params, payload }) =>
        asOwner((owner) => packs.update(owner, params.id, payload)),
      )
      .handle("deletePack", ({ params }) => asOwner((owner) => packs.remove(owner, params.id)))
      .handle("duplicatePack", ({ params }) =>
        asOwner((owner) => packs.duplicate(owner, params.id)),
      )
      .handle("listNights", () => asOwner((owner) => nights.list(owner)))
      .handle("createNight", ({ payload }) => asOwner((owner) => nights.create(owner, payload)))
      .handle("getNight", ({ params }) => asOwner((owner) => nights.get(owner, params.id)))
      .handle("updateNight", ({ params, payload }) =>
        asOwner((owner) => nights.update(owner, params.id, payload)),
      )
      .handle("deleteNight", ({ params }) => asOwner((owner) => nights.remove(owner, params.id)))
      .handle("startNight", ({ params }) => asOwner((owner) => plans.start(owner, params.id)))
      .handle("loadPack", ({ params, payload }) =>
        asOwner((owner) =>
          ownedRoom(params.code).pipe(
            Effect.flatMap((room) => plans.loadPack(owner, room, payload.packId)),
          ),
        ),
      )
      .handle("nextGame", ({ params }) =>
        asOwner((owner) =>
          ownedRoom(params.code).pipe(Effect.flatMap((room) => plans.next(owner, room))),
        ),
      );
  }),
);
