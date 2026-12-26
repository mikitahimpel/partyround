import { Context, type Effect, type Stream } from "effect";

import type { DisplaySourceUnavailable, PairingCodeUnavailable } from "./display-errors.ts";
import type { DisplayEvent } from "./display-event.ts";

export type DisplaySourceShape = {
  readonly events: Stream.Stream<DisplayEvent, DisplaySourceUnavailable>;
  readonly requestPairingCode: Effect.Effect<void, PairingCodeUnavailable>;
};

/** Where the display's public events come from: fixtures today, the room socket later. */
export class DisplaySource extends Context.Service<DisplaySource, DisplaySourceShape>()(
  "DisplaySource",
) {}
