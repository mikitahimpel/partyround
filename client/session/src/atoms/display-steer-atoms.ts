import { Effect } from "effect";
import type { HostStep } from "@partyround/game-sdk";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";
import type { DisplayCredentials } from "../display/display-credentials";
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
  Effect.fnUntraced(function* ({ display, roomCode, step }: DisplaySteer) {
    const client = yield* ApiClient;
    yield* client.displays.steer({
      params: { displayId: display.displayId },
      headers: { [DISPLAY_TOKEN_HEADER]: display.token },
      payload: { roomCode, step },
    });
  }),
);
