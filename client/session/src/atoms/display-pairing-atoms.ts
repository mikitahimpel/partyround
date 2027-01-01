import { Effect, Option, Queue, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";
import type { DisplayCredentials } from "../display/display-credentials";
import { runPairingLoop, type PairingCalls } from "../display/pairing-loop";
import { initialPairing, transitionPairing } from "../display/pairing-machine";
import type { PairingInput, PairingState } from "../display/pairing-state";
import { ApiClient } from "./api-client";

// The host app seeds this before the display mounts: the web from localStorage, the TV from
// its own storage. It persists `displayOf(pairing)` whenever that changes.
export const storedDisplayAtom = Atom.make<Option.Option<DisplayCredentials>>(Option.none()).pipe(
  Atom.keepAlive,
);

const pairingCalls = Effect.gen(function* () {
  const client = yield* ApiClient;
  const pairing = (display: DisplayCredentials) =>
    client.displays
      .pairing({
        params: { displayId: display.displayId },
        headers: { [DISPLAY_TOKEN_HEADER]: display.token },
      })
      .pipe(
        Effect.map(Option.some),
        Effect.catchTag("NotFound", () => Effect.succeedNone),
      );
  return { register: client.displays.register(), pairing } satisfies PairingCalls<unknown>;
});

const pairingInputs = (stored: Option.Option<DisplayCredentials>) =>
  Stream.unwrap(
    Effect.map(pairingCalls, (calls) =>
      Stream.callback<PairingInput>((queue) =>
        runPairingLoop({ calls, stored, emit: (input) => Queue.offer(queue, input) }),
      ),
    ),
  );

const pairingResult = ApiClient.runtime.atom((get) =>
  pairingInputs(get.once(storedDisplayAtom)).pipe(
    Stream.scan(() => initialPairing, transitionPairing),
  ),
);

export const displayPairingAtom = Atom.map(pairingResult, (result): PairingState =>
  AsyncResult.getOrElse(result, () => initialPairing),
);

/**
 * Forgets the room this display shows and asks for a fresh pairing code as a new display. The
 * host app clears its own copy of the credentials too, so a restart does not bring them back.
 */
export const forgetDisplayAtom = Atom.fnSync((_: void, get) => {
  get.set(storedDisplayAtom, Option.none());
  get.refresh(pairingResult);
});

// The display speaks for itself with its own id and token, never with a host's session.
const asDisplay = (display: DisplayCredentials) => ({
  params: { displayId: display.displayId },
  headers: { [DISPLAY_TOKEN_HEADER]: display.token },
});

/** The code this display shows to be linked to a host's account, confirmed on the web. */
export const startDisplayLinkAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* (display: DisplayCredentials) {
    const client = yield* ApiClient;
    return yield* client.displays.startLink(asDisplay(display));
  }),
);

export interface ChosenRoom {
  readonly display: DisplayCredentials;
  readonly roomCode: string;
}

/** A linked display shows one of its host's rooms; the pairing loop then reports it. */
export const chooseDisplayRoomAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* ({ display, roomCode }: ChosenRoom) {
    const client = yield* ApiClient;
    return yield* client.displays.chooseRoom({ ...asDisplay(display), payload: { roomCode } });
  }),
);

/**
 * A linked display leaves the room it shows for the host's list. The pairing loop starts over,
 * so the list is on screen at once rather than at the next poll.
 */
export const leaveDisplayRoomAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* (display: DisplayCredentials, get: Atom.FnContext) {
    const client = yield* ApiClient;
    yield* client.displays.leaveRoom(asDisplay(display));
    get.refresh(pairingResult);
  }),
);

/**
 * Ends this display's link to an account and starts again as a new, unlinked display. The host
 * app clears its own copy of the credentials too.
 */
export const signOutDisplayAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* (display: DisplayCredentials, get: Atom.FnContext) {
    const client = yield* ApiClient;
    yield* client.displays.signOut(asDisplay(display));
    get.set(storedDisplayAtom, Option.none());
    get.refresh(pairingResult);
  }),
);
