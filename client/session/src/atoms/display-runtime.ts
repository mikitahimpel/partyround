import { Layer } from "effect";
import { Atom } from "effect/reactivity";
import { Socket } from "effect/socket";
import { DisplaySocket } from "../socket/display-socket";
import { SessionConfig } from "../socket/session-config";
import { sessionConfigAtom } from "./session-config";

export const displayRuntime = Atom.runtime((get) =>
  DisplaySocket.layer.pipe(
    Layer.provide(
      Layer.merge(
        Socket.layerWebSocketConstructorGlobal,
        Layer.succeed(SessionConfig, get(sessionConfigAtom)),
      ),
    ),
  ),
);
