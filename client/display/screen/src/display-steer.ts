import { Effect } from "effect";
import type { Atom } from "effect/reactivity";
import { ApiClient, roomAtom } from "@partyround/client-session";
import type { HostStep } from "@partyround/game-sdk";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";

import {
  HostDialogs,
  type HostPress,
  HostSender,
  HostStepFailure,
  pressHost,
} from "./host-press.ts";
import type { HostRemote } from "./host-remote.ts";

const isStepFailure = (error: unknown): error is HostStepFailure =>
  HostStepFailure.$is("Refused")(error) || HostStepFailure.$is("NotHost")(error);

// Anything but a refusal (no network, a server error) reads as the room not answering.
const orUnreachable = (error: unknown) =>
  Effect.fail(isStepFailure(error) ? error : HostStepFailure.Unreachable());

export interface DisplayPress {
  readonly remote: HostRemote;
  readonly press: HostPress;
  /** The platform's system dialogs: `window.confirm` in a browser, `Alert` on the Apple TV. */
  readonly dialogs: HostDialogs["Service"];
}

/**
 * A press on a TV linked to the host. The display speaks with its own id and token; the server
 * takes the step for the account it is linked to, or says why not.
 */
export const pressDisplayHostAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* ({ remote, press, dialogs }: DisplayPress, get: Atom.FnContext) {
    const client = yield* ApiClient;
    // Finishing the night keeps the room on its last game, so no socket message says the plan
    // moved: the TV reads the room again to show it.
    const refreshAfter = (step: HostStep) =>
      step._tag === "Night"
        ? Effect.sync(() => get.refresh(roomAtom(remote.roomCode)))
        : Effect.void;
    const send = (step: HostStep) =>
      client.displays
        .steer({
          params: { displayId: remote.display.displayId },
          headers: { [DISPLAY_TOKEN_HEADER]: remote.display.token },
          payload: { roomCode: remote.roomCode, step },
        })
        .pipe(
          Effect.andThen(refreshAfter(step)),
          Effect.catchTags({
            StepRefused: ({ reason }) => Effect.fail(HostStepFailure.Refused({ reason })),
            TvNotHost: ({ reason }) => Effect.fail(HostStepFailure.NotHost({ reason })),
          }),
          Effect.catch(orUnreachable),
        );
    yield* pressHost(press).pipe(
      Effect.provideService(HostDialogs, dialogs),
      Effect.provideService(HostSender, { send }),
    );
  }),
);
