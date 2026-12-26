import { Context, Effect, Layer, Stream } from "effect";
import { Socket } from "effect/socket";
import {
  decodeMessageResult,
  makeDisplayEventSchema,
  type AnyGameDefinition,
  type DisplayEvent,
} from "@partyround/game-core";
import type { DisplayKey } from "../display/display-credentials";
import type { DisplaySessionInput, GameDisplayView } from "../display/display-session-state";
import { runConnectionLoop } from "./connection-loop";
import { displaySocketUrl, SessionConfig } from "./session-config";

const OPEN_TIMEOUT_MS = 10_000;

const decoders = new WeakMap<AnyGameDefinition, (raw: string) => unknown>();

const displayDecoderFor = <G extends AnyGameDefinition>(game: G) => {
  type Event = DisplayEvent<GameDisplayView<G>>;
  const cached = decoders.get(game);
  if (cached) return cached as ReturnType<typeof decodeMessageResult<Event>>;
  const decode = decodeMessageResult<Event>(makeDisplayEventSchema(game.schemas.displayView));
  decoders.set(game, decode);
  return decode;
};

export class DisplaySocket extends Context.Service<DisplaySocket>()("DisplaySocket", {
  make: Effect.gen(function* () {
    const makeWebSocket = yield* Socket.WebSocketConstructor;
    const config = yield* SessionConfig;

    const connect = Effect.fn("DisplaySocket.connect")(function* <G extends AnyGameDefinition>(
      game: G,
      key: DisplayKey,
    ) {
      type View = GameDisplayView<G>;
      const decode = displayDecoderFor(game);
      const socket = yield* Socket.makeWebSocket(displaySocketUrl(config, key), {
        openTimeout: OPEN_TIMEOUT_MS,
      }).pipe(Effect.provideService(Socket.WebSocketConstructor, makeWebSocket));
      const writer = yield* socket.writer;
      return Stream.callback<DisplaySessionInput<View>>((inputs) =>
        runConnectionLoop({ socket, writer, decode, inputs }),
      );
    });

    return { connect };
  }),
}) {
  static readonly layer = Layer.effect(DisplaySocket, DisplaySocket.make);
}
