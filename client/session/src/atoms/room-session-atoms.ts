import { Data, Effect, Match, type Option, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import {
  ClientMessage,
  projectRoomForClient,
  type AnyGameDefinition,
  type GameAction,
  type GameClient,
  type GameEvent,
  type GamePlayerView,
  type RoomAction,
  type RoomCommand,
  type RoomLobbyView,
  type RoomState,
} from "@partyround/game-sdk";
import type { ConnectionState } from "../connection/connection-state";
import type { RoomKey } from "../room/room-key";
import { initialSession, transitionSession } from "../room/room-session-machine";
import type { RoomSessionState, SessionState } from "../room/room-session-state";
import { RoomSocket } from "../socket/room-socket";
import { sessionRuntime } from "./session-runtime";

export type RoomModel<Model> = Data.TaggedEnum<{
  Joining: {};
  InRoom: { readonly room: RoomState<Model> };
  Switched: { readonly mode: string };
}>;

interface RoomModelDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: RoomModel<this["A"]>;
}

export const RoomModel = Data.taggedEnum<RoomModelDefinition>();

export type RoomPhaseView = RoomState<unknown>["_tag"] | "Joining" | "Switched";

/**
 * The lobby, where the page shows the room code and the setup instead of the game. Joining
 * counts too: most players arrive at the lobby, so the page keeps its shape while it connects.
 */
export const isLobbyPhase = (phase: RoomPhaseView) =>
  phase === "Joining" || phase === "Lobby" || phase === "Starting";

const modelOf = <G extends AnyGameDefinition, Model>(
  client: GameClient<G, Model>,
  room: RoomSessionState<GamePlayerView<G>, GameEvent<G>>,
  viewer: string,
): RoomModel<Model> =>
  Match.valueTags(room, {
    Joining: (): RoomModel<Model> => RoomModel.Joining(),
    Live: (live): RoomModel<Model> =>
      RoomModel.InRoom({ room: projectRoomForClient(client, live.room, viewer) }),
    Switched: ({ mode }): RoomModel<Model> => RoomModel.Switched({ mode }),
  });

export const makeRoomSessionAtoms = <G extends AnyGameDefinition, Model>(
  client: GameClient<G, Model>,
) => {
  type State = SessionState<GamePlayerView<G>, GameEvent<G>>;
  const initial = initialSession<GamePlayerView<G>, GameEvent<G>>;

  const link = Atom.family((key: RoomKey) =>
    sessionRuntime.atom(RoomSocket.use((socket) => socket.connect(client.game, key))),
  );

  const sessionResult = Atom.family((key: RoomKey) =>
    sessionRuntime.atom((get) =>
      Stream.unwrap(
        get
          .result(link(key))
          .pipe(
            Effect.map((opened) => opened.inputs.pipe(Stream.scan(initial, transitionSession))),
          ),
      ),
    ),
  );

  const session = Atom.family((key: RoomKey) =>
    Atom.map(sessionResult(key), (result): State => AsyncResult.getOrElse(result, initial)),
  );

  const connection = Atom.family((key: RoomKey) =>
    Atom.map(session(key), (state): ConnectionState => state.connection),
  );

  const model = Atom.family((key: RoomKey) =>
    Atom.map(session(key), (state) => modelOf(client, state.room, key.playerId)),
  );

  // The room as the server last sent it to this player, before the game's client projection.
  const liveRoom = Atom.family((key: RoomKey) =>
    Atom.map(session(key), (state): RoomState<GamePlayerView<G>> | null =>
      state.room._tag === "Live" ? state.room.room : null,
    ),
  );

  // The game a room moved on to, once the host pressed Next game; `null` while it plays this one.
  const switched = Atom.family((key: RoomKey) =>
    Atom.map(session(key), (state): string | null =>
      state.room._tag === "Switched" ? state.room.mode : null,
    ),
  );

  // Where the room stands for the page around the game: still joining, or one of the room's
  // phases ("Lobby", "Starting", "Playing", "Finished").
  const phase = Atom.family((key: RoomKey) =>
    Atom.map(model(key), (current): RoomPhaseView =>
      current._tag === "InRoom" ? current.room._tag : current._tag,
    ),
  );

  // The pack the host loaded since this player connected, pushed by the room.
  const loadedPack = Atom.family((key: RoomKey) =>
    Atom.map(session(key), (state) => state.loadedPack),
  );

  // The room beside its games, as it last told this player.
  const lobby = Atom.family((key: RoomKey) =>
    Atom.map(session(key), (state): Option.Option<RoomLobbyView> => state.lobby),
  );

  const sendRoomAction = Atom.family((key: RoomKey) =>
    sessionRuntime.fn((action: RoomAction, get) =>
      get.result(link(key)).pipe(Effect.flatMap((opened) => opened.tell(action))),
    ),
  );

  // Sends over the room's open socket; any atom runtime may call it, the socket's own runs it.
  const send = (key: RoomKey, message: ClientMessage<GameAction<G>>, get: Atom.FnContext) =>
    get.result(link(key)).pipe(Effect.flatMap((opened) => opened.request(message)));

  const sendGame = Atom.family((key: RoomKey) =>
    sessionRuntime.fn((action: GameAction<G>, get) =>
      send(key, ClientMessage.Game({ action }), get),
    ),
  );

  const sendRoom = Atom.family((key: RoomKey) =>
    sessionRuntime.fn((command: RoomCommand, get) =>
      send(key, ClientMessage.Room({ command }), get),
    ),
  );

  return {
    session,
    connection,
    model,
    liveRoom,
    phase,
    loadedPack,
    switched,
    send,
    sendGame,
    sendRoom,
    lobby,
    sendRoomAction,
  };
};

export type RoomSessionAtoms<G extends AnyGameDefinition, Model> = ReturnType<
  typeof makeRoomSessionAtoms<G, Model>
>;
