import { Effect, Option, Schema } from "effect";
import { ProtocolError, type HostStep, type Rejected, type RoomInput } from "@partyround/game-sdk";
import { codecsFor } from "./game-codecs";
import { applyInput } from "./room-apply";
import { RoomNotOpened } from "./room-errors";
import { RoomStore } from "./room-store";

/** Why the room turned a host step down, in the words the room's own rejections use. */
export interface StepRefusal {
  readonly reason: string;
  readonly message: string;
}

const malformed = (message: string) => new ProtocolError({ reason: "MalformedMessage", message });

// The game night lives in the library, outside the room; the worker takes that step itself.
const NIGHT_IS_NOT_HERE = "The game night moves through the library, not the room";

const inputOf = (hostId: string, step: HostStep<unknown>) => {
  if (step._tag === "Room") {
    const input: RoomInput<unknown> = { _tag: step.command._tag, playerId: hostId };
    return Effect.succeed(input);
  }
  if (step._tag === "Game") {
    const actor = { _tag: "Player", playerId: hostId, role: "host" } as const;
    const input: RoomInput<unknown> = { _tag: "Play", actor, action: step.action };
    return Effect.succeed(input);
  }
  return Effect.fail(malformed(NIGHT_IS_NOT_HERE));
};

const refusalOf = (error: Rejected | ProtocolError): StepRefusal => ({
  reason: error.reason,
  message: error.message,
});

/**
 * A step from a TV linked to the room's owner, applied as the host. The caller has already
 * checked the TV: `hostId` is the room owner's id. A game action counts as the host's even
 * while their phone is offline; Start and End still need the host's seat in the room.
 */
export const steer = Effect.fn("steer")(function* (hostId: string, step: unknown) {
  const store = yield* RoomStore;
  const found = yield* store.load();
  if (Option.isNone(found)) return yield* new RoomNotOpened();
  const stored = found.value;
  const decode = Schema.decodeUnknownEffect(codecsFor(stored.definition).hostStep);
  return yield* decode(step).pipe(
    Effect.mapError((error) => malformed(String(error.issue))),
    Effect.flatMap((decoded) => inputOf(hostId, decoded)),
    Effect.flatMap((input) => applyInput(stored, input)),
    Effect.as(Option.none<StepRefusal>()),
    Effect.catchTags({
      Rejected: (error) => Effect.succeed(Option.some(refusalOf(error))),
      ProtocolError: (error) => Effect.succeed(Option.some(refusalOf(error))),
    }),
  );
});
