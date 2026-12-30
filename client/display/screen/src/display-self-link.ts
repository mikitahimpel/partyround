import { Data, Effect } from "effect";
import { ApiClient, type PairingState } from "@partyround/client-session";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";

/** How a browser display the host opened from their room ended up. */
export type SelfLink = Data.TaggedEnum<{
  /** Linked to the host's account, as a signed-in Apple TV is: it may steer the room. */
  Linked: {};
  /** A guest account can't hold a TV, so the tab only shows the room, paired by its code. */
  Paired: {};
  /** The signed-in account does not own the room: the tab keeps showing its code. */
  NotHost: {};
  /** The display is between pairing states; the next one decides. */
  Waiting: {};
}>;
export const SelfLink = Data.taggedEnum<SelfLink>();

export interface SelfLinkRequest {
  readonly roomCode: string;
  readonly pairing: PairingState;
}

const asDisplay = (display: { readonly displayId: string; readonly token: string }) => ({
  params: { displayId: display.displayId },
  headers: { [DISPLAY_TOKEN_HEADER]: display.token },
});

/**
 * A browser tab the host opened from their room, signed in. It checks that the room is the
 * account's first, then reuses the tab's link when it already has one, and only links a new
 * display when the tab holds none. A guest pairs by the room code instead.
 */
export const selfLinkDisplayAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* ({ roomCode, pairing }: SelfLinkRequest) {
    const client = yield* ApiClient;
    const user = yield* client.session.currentUser();
    const room = yield* client.rooms.get({ params: { code: roomCode } });
    if (room.createdBy !== user.id) return SelfLink.NotHost();

    const linked = pairing._tag === "Linked" || (pairing._tag === "Paired" && pairing.owner);
    if (linked) {
      yield* client.displays.chooseRoom({ ...asDisplay(pairing.display), payload: { roomCode } });
      return SelfLink.Linked();
    }
    if (pairing._tag !== "Unpaired") return SelfLink.Waiting();

    if (user.isGuest) {
      const pairingCode = pairing.code;
      yield* client.displays.pair({ params: { code: roomCode }, payload: { pairingCode } });
      return SelfLink.Paired();
    }
    const link = yield* client.displays.startLink(asDisplay(pairing.display));
    yield* client.displays.confirmLink({ payload: { code: link.code } });
    yield* client.displays.chooseRoom({ ...asDisplay(pairing.display), payload: { roomCode } });
    return SelfLink.Linked();
  }),
);
