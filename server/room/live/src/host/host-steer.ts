import { Effect, Option, Schema } from "effect";
import {
  Actor,
  ProtocolError,
  roomInputOf,
  type HostStep,
  type Rejected,
} from "@partyround/game-sdk";
import { codecsFor, type GameCodecs } from "./game-codecs";
import { applyInput } from "./room-apply";
import { RoomNotOpened } from "./room-errors";
import { RoomStore } from "./room-store";

const malformed = (message: string) => new ProtocolError({ reason: "MalformedMessage", message });

// The game night lives in the library, outside the room; the worker takes that step itself.
const NIGHT_IS_NOT_HERE = "The game night moves through the library, not the room";

const inputOf = (codecs: GameCodecs, hostId: string, step: HostStep) => {
  const inputs = codecs.roomInput.cases;
  if (step._tag === "Room") {
    return Effect.succeed(roomInputOf<unknown>(step.command, hostId));
  }
  if (step._tag === "Game") {
    const actor = Actor.cases.Player.make({ playerId: hostId, role: "host" });
    return Effect.succeed(inputs.Play.make({ actor, action: step.action }));
  }
  return Effect.fail(malformed(NIGHT_IS_NOT_HERE));
};

/**
 * A step from a TV linked to the room's owner, applied as the host. The caller has already
 * checked the TV: `hostId` is the room owner's id. A game action counts as the host's even
 * while their phone is offline; Start and End still need the host's seat in the room.
 *
 * Succeeds with the room's refusal, if it refused, for the TV to explain. A step the game's
 * codec cannot read fails with `ProtocolError`: the sender is broken, not the moment.
 */
export const steer = Effect.fn("steer")(function* (hostId: string, step: unknown) {
  const store = yield* RoomStore;
  const found = yield* store.load();
  if (Option.isNone(found)) return yield* new RoomNotOpened();
  const stored = found.value;
  const codecs = codecsFor(stored.definition);
  const decoded = yield* Schema.decodeUnknownEffect(codecs.hostStep)(step).pipe(
    Effect.mapError((error) => malformed(String(error.issue))),
  );
  const input = yield* inputOf(codecs, hostId, decoded);
  return yield* applyInput(stored, input).pipe(
    Effect.as(Option.none<Rejected>()),
    Effect.catchTag("Rejected", (refusal) => Effect.succeed(Option.some(refusal))),
  );
});
