import { Layer } from "effect";
import { AiHandlersLive } from "./ai-handlers";
import { DiagnosticsHandlersLive } from "./diagnostics-handlers";
import { GamesHandlersLive } from "./games-handlers";
import { RoomsHandlersLive } from "./rooms-handlers";
import { SessionHandlersLive } from "./session-handlers";

export const ApiHandlersLive = Layer.mergeAll(
  SessionHandlersLive,
  RoomsHandlersLive,
  GamesHandlersLive,
  AiHandlersLive,
  DiagnosticsHandlersLive,
);
