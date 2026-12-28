import { Layer } from "effect";
import { AiHandlersLive } from "./ai-handlers";
import { ConnectedAppsHandlersLive } from "./connected-apps-handlers";
import { DiagnosticsHandlersLive } from "./diagnostics-handlers";
import { DisplaysHandlersLive } from "./displays-handlers";
import { ImagesHandlersLive } from "./images-handlers";
import { LibraryHandlersLive } from "./library-handlers";
import { RoomsHandlersLive } from "./rooms-handlers";
import { SessionHandlersLive } from "./session-handlers";

export const ApiHandlersLive = Layer.mergeAll(
  SessionHandlersLive,
  RoomsHandlersLive,
  DisplaysHandlersLive,
  AiHandlersLive,
  LibraryHandlersLive,
  ImagesHandlersLive,
  DiagnosticsHandlersLive,
  ConnectedAppsHandlersLive,
);
