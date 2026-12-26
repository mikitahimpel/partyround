import { describe, expect, it } from "@effect/vitest";

import { quizAnswering, quizAsking, quizRoundOver } from "../games/quiz/quiz-fixtures.ts";
import { DisplayEvent } from "./display-event.ts";
import type { DisplayEvent as Event } from "./display-event.ts";
import { transition } from "./display-machine.ts";
import { type DisplayState, initialDisplayState } from "./display-state.ts";
import { fixtureSeats, standingsOf } from "./fixtures/fixture-seats.ts";

const Events = DisplayEvent.cases;
const room = { joinCode: "KTZQ", joinUrl: "https://partyround.app/j/KTZQ", gameTitle: "Quiz" };
const round = { number: 1, total: 3, startedAt: 0, endsAt: 30_000 };
const standings = standingsOf([["p-ana", 100, 100]]);
const [ana, ben, chloe] = fixtureSeats;

function run(events: ReadonlyArray<Event>, from: DisplayState = initialDisplayState) {
  return events.reduce(transition, from);
}

const offered = Events.PairingOffered.make({ code: "A1", pairUrl: "u", expiresAt: 1 });
const paired = Events.Paired.make({ room, seats: [ana!, ben!] });
const started = Events.RoundStarted.make({ round, view: quizAsking });
const revealed = Events.RoundRevealed.make({ view: quizRoundOver, standings });
const shown = Events.StandingsShown.make({ standings });
const finished = Events.GameFinished.make({ standings });

describe("display machine", () => {
  it("walks a whole game through every screen", () => {
    const tags = [offered, paired, started, revealed, shown, finished].reduce(
      (seen, event) => {
        const state = transition(seen.state, event);
        return { state, tags: [...seen.tags, state._tag] };
      },
      { state: initialDisplayState, tags: [] as Array<string> },
    ).tags;
    expect(tags).toEqual(["Pairing", "Lobby", "Playing", "Reveal", "Scoreboard", "Podium"]);
  });

  it("expires only a pairing code that is on screen", () => {
    expect(run([Events.PairingExpired.make({})])._tag).toBe("AwaitingCode");
    expect(run([offered, Events.PairingExpired.make({})])._tag).toBe("PairingExpired");
    expect(run([offered, Events.PairingExpired.make({}), offered])._tag).toBe("Pairing");
  });

  it("keeps seats in arrival order and drops players who leave", () => {
    const joined = Events.PlayerJoined.make({ seat: chloe! });
    const left = Events.PlayerLeft.make({ playerId: ben!.playerId });
    const state = run([offered, paired, joined, joined, left]);
    expect(state._tag === "Lobby" && state.session.seats.map((seat) => seat.name)).toEqual([
      "Ana",
      "Chloé",
    ]);
  });

  it("updates the game view while a round is played", () => {
    const progressed = Events.RoundProgressed.make({ view: quizAnswering });
    const state = run([offered, paired, started, progressed]);
    expect(state._tag === "Playing" && state.view).toEqual(quizAnswering);
    expect(state._tag === "Playing" && state.round).toEqual(round);
  });

  it("ignores events that do not fit the current screen", () => {
    const lobby = run([offered, paired]);
    expect(run([revealed, shown, finished, offered], lobby)).toEqual(lobby);
    expect(run([started, revealed, shown], initialDisplayState)).toEqual(initialDisplayState);
  });

  it("goes back to the lobby after the podium and forgets the room when unpaired", () => {
    const podium = run([offered, paired, started, finished]);
    expect(run([Events.ReturnedToLobby.make({})], podium)._tag).toBe("Lobby");
    expect(run([Events.Unpaired.make({})], podium)._tag).toBe("AwaitingCode");
  });
});
