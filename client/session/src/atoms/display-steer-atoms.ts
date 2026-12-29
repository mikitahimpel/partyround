import { Effect } from "effect";
import type { Atom } from "effect/reactivity";
import type { HostStep } from "@partyround/game-sdk";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";
import type { DisplayCredentials } from "../display/display-credentials";
import { roomAtom } from "./api-atoms";
import { ApiClient } from "./api-client";

export interface DisplaySteer {
  readonly display: DisplayCredentials;
  readonly roomCode: string;
  readonly step: HostStep<unknown>;
}

/**
 * A host step from a TV linked to the host's account. The display speaks with its own id and
 * token; the server takes the step for the account it is linked to, or refuses it.
 */
export const steerRoomAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* ({ display, roomCode, step }: DisplaySteer, get: Atom.FnContext) {
    const client = yield* ApiClient;
    yield* client.displays.steer({
      params: { displayId: display.displayId },
      headers: { [DISPLAY_TOKEN_HEADER]: display.token },
      payload: { roomCode, step },
    });
    // Finishing the night keeps the room on its last game, so no socket message says the plan
    // moved: the TV reads the room again to show it.
    if (step._tag === "Night") get.refresh(roomAtom(roomCode));
  }),
);
