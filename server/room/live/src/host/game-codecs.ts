import { Schema } from "effect";
import {
  makeClientMessageSchema,
  makeDisplayEventSchema,
  makeHostStepSchema,
  makePausedTimers,
  makePendingTimer,
  makeRoomInputSchema,
  makeRoomStateSchema,
  makeRoomViewSchema,
  makeServerMessageSchema,
  type AnyGameDefinition,
  type ClientMessage,
  type DisplayEvent,
  type HostStep,
  type PausedTimers,
  type PendingTimer,
  type RoomInput,
  type RoomState,
  type ServerMessage,
  type TaggedMessageSchema,
} from "@partyround/game-sdk";

export interface RoomRecord {
  readonly config: unknown;
  readonly room: RoomState<unknown>;
  readonly timers: ReadonlyArray<PendingTimer<RoomInput<unknown>>>;
  // A pack loaded before the game starts: the host's setup actions, applied once it does.
  readonly setup?: ReadonlyArray<unknown>;
  // The timers of a game that ended or was set aside, given back when it resumes.
  readonly paused?: PausedTimers<RoomInput<unknown>>;
}

export interface GameCodecs {
  readonly record: Schema.Codec<RoomRecord, unknown>;
  readonly clientMessage: TaggedMessageSchema<ClientMessage<unknown>>;
  readonly serverMessage: Schema.Codec<ServerMessage<unknown, unknown>, unknown>;
  readonly roomView: Schema.Codec<RoomState<unknown>, unknown>;
  readonly displayEvent: Schema.Codec<DisplayEvent<unknown>, unknown>;
  readonly hostStep: Schema.Codec<HostStep<unknown>, unknown>;
}

const makeCodecs = (definition: AnyGameDefinition): GameCodecs => {
  const { schemas } = definition;
  const input = makeRoomInputSchema(schemas.action);
  const timer = makePendingTimer(input);
  return {
    record: Schema.Struct({
      config: schemas.config,
      room: makeRoomStateSchema(schemas.state),
      timers: Schema.Array(timer),
      setup: Schema.optional(Schema.Array(schemas.action)),
      paused: Schema.optional(makePausedTimers(input)),
    }),
    clientMessage: makeClientMessageSchema(schemas.action),
    serverMessage: makeServerMessageSchema({ view: schemas.playerView, event: schemas.event }),
    roomView: makeRoomViewSchema(schemas.playerView),
    displayEvent: makeDisplayEventSchema(schemas.displayView),
    hostStep: makeHostStepSchema(schemas.action),
  };
};

const cache = new WeakMap<AnyGameDefinition, GameCodecs>();

export const codecsFor = (definition: AnyGameDefinition): GameCodecs => {
  const cached = cache.get(definition);
  if (cached) return cached;
  const codecs = makeCodecs(definition);
  cache.set(definition, codecs);
  return codecs;
};
