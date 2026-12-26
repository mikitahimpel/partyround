import { Layer } from "effect";
import { Atom } from "effect/reactivity";
import { Socket } from "effect/socket";
import { RoomSocket } from "../socket/room-socket";
import { SessionConfig } from "../socket/session-config";
import { sessionConfigAtom } from "./session-config";

export const sessionRuntime = Atom.runtime((get) =>
  RoomSocket.layer.pipe(
    Layer.provide(
      Layer.merge(
        Socket.layerWebSocketConstructorGlobal,
        Layer.succeed(SessionConfig, get(sessionConfigAtom)),
      ),
    ),
  ),
);
