import {
  decodeMessageResult,
  encodeMessage,
  makeClientMessageSchema,
  makeServerMessageSchema,
  type AnyGameDefinition,
  type ClientMessage,
  type GameAction,
  type GameEvent,
  type GamePlayerView,
  type ServerMessage,
} from "@partyround/game-core";

export interface ClientCodecs<G extends AnyGameDefinition> {
  readonly decode: ReturnType<
    typeof decodeMessageResult<ServerMessage<GamePlayerView<G>, GameEvent<G>>>
  >;
  readonly encode: (message: ClientMessage<GameAction<G>>) => string;
}

const makeCodecs = <G extends AnyGameDefinition>(game: G): ClientCodecs<G> => {
  const { schemas } = game;
  const server = makeServerMessageSchema({ view: schemas.playerView, event: schemas.event });
  return {
    decode: decodeMessageResult<ServerMessage<GamePlayerView<G>, GameEvent<G>>>(server),
    encode: encodeMessage<ClientMessage<GameAction<G>>>(makeClientMessageSchema(schemas.action)),
  };
};

const cache = new WeakMap<AnyGameDefinition, ClientCodecs<AnyGameDefinition>>();

export const clientCodecsFor = <G extends AnyGameDefinition>(game: G): ClientCodecs<G> => {
  const cached = cache.get(game);
  if (cached) return cached;
  const codecs = makeCodecs(game);
  cache.set(game, codecs);
  return codecs;
};
