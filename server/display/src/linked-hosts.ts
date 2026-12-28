import { Context, type Effect } from "effect";
import type { OwnedRoom } from "@partyround/protocol-display";

/**
 * What a linked TV needs to know about its host: their name and their rooms. The platform
 * answers it from the room and user services.
 */
export class LinkedHosts extends Context.Service<
  LinkedHosts,
  {
    readonly name: (userId: string) => Effect.Effect<string>;
    readonly rooms: (userId: string) => Effect.Effect<ReadonlyArray<OwnedRoom>>;
  }
>()("LinkedHosts") {}
