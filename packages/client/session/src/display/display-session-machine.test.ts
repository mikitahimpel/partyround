import { describe, expect, it } from "vitest";
import type { DisplayView } from "@partyround/game-core";
import { CloseReason, ConnectionEvent, ConnectionState } from "../connection/connection-state";
import { LinkInput } from "../socket/link-input";
import {
  endsDisplayLink,
  initialDisplaySession,
  isRevokedInput,
  transitionDisplaySession,
} from "./display-session-machine";
import { DisplayScreen, type DisplaySessionInput } from "./display-session-state";

type View = { readonly round: number };
const view = (round: number): DisplayView<View> => ({
  room: { _tag: "Playing", seats: [], game: { round } },
  timerEndsAt: null,
});
const snapshot = (round: number): DisplaySessionInput<View> =>
  LinkInput.Server({ message: { _tag: "Snapshot", view: view(round) } });
const revoked: DisplaySessionInput<View> = LinkInput.Server({ message: { _tag: "Revoked" } });
const opened: DisplaySessionInput<View> = LinkInput.Connection({ event: ConnectionEvent.Opened() });

const run = (inputs: ReadonlyArray<DisplaySessionInput<View>>) =>
  inputs.reduce(transitionDisplaySession, initialDisplaySession<View>());

describe("display session machine", () => {
  it("waits for the first snapshot, then shows the latest one", () => {
    expect(run([opened]).screen).toEqual(DisplayScreen.Waiting());
    expect(run([opened, snapshot(1), snapshot(2)]).screen).toEqual(
      DisplayScreen.Showing({ view: view(2) }),
    );
    expect(run([opened]).connection).toEqual(ConnectionState.Open());
  });

  it("forgets the room when revoked and ignores anything that arrives after", () => {
    const state = run([opened, snapshot(1), revoked, snapshot(2)]);
    expect(state.screen).toEqual(DisplayScreen.Revoked());
    expect(state.connection).toEqual(ConnectionState.Closed({ reason: CloseReason.Revoked() }));
  });

  it("recognises the revoke that ends the stream", () => {
    expect(isRevokedInput(revoked)).toBe(true);
    expect(isRevokedInput(snapshot(1))).toBe(false);
    expect(isRevokedInput(opened)).toBe(false);
  });

  it("ends the link when the room switches game, ready to reconnect as the next one", () => {
    const switched: DisplaySessionInput<View> = LinkInput.Server({
      message: { _tag: "Switched", mode: "quiz" },
    });
    expect(run([opened, snapshot(1), switched]).screen).toEqual(
      DisplayScreen.Switched({ mode: "quiz" }),
    );
    expect(endsDisplayLink(switched)).toBe(true);
    expect(endsDisplayLink(snapshot(1))).toBe(false);
  });
});
