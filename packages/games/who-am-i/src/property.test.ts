import { Arbitrary, Equal, Result, Schema } from "effect";
import { describe, it } from "vitest";
import { assertProperty } from "@partyround/game-core/testing";
import { WhoAmI } from "./definition";
import { WhoAmIAction, WhoAmIState } from "./schema";
import { actor, context, PLAYERS, roleNameFor, writing } from "./fixtures.test-support";

const MAX_SCRIPT_LENGTH = 60;

const Player = Schema.Literals(PLAYERS);
// "Helpful" commands make the script progress: random names would almost never be guessed.
const Command = Schema.Union([
  Schema.TaggedStruct("Random", { player: Player, action: WhoAmIAction }),
  Schema.TaggedStruct("Helpful", { player: Player }),
]);
type Command = typeof Command.Type;

const helpfulAction = (state: WhoAmIState, player: string): WhoAmIAction => {
  if (state._tag === "Writing") return { _tag: "WriteRole", name: roleNameFor(player) };
  if (state._tag === "RoundOver") return { _tag: "NextRound" };
  const card = state.cards.find((candidate) => candidate.holder === player);
  return { _tag: "Guess", guess: roleNameFor(card?.author ?? "") };
};

const actionFor = (state: WhoAmIState, command: Command) =>
  command._tag === "Random" ? command.action : helpfulAction(state, command.player);

const roundTrips = (state: WhoAmIState) => {
  const encoded = Schema.encodeSync(WhoAmIState)(state);
  return Equal.equals(Schema.decodeUnknownSync(WhoAmIState)(encoded), state);
};

const hidesOwnSecret = (state: WhoAmIState) =>
  state._tag === "RoundOver" ||
  PLAYERS.every((player) =>
    WhoAmI.projectPlayer(state, player).roles.every(
      (role) => role.createdTo !== player || role.isGuessed || role.name === null,
    ),
  );

const turnIsOpen = (state: WhoAmIState) =>
  state._tag !== "Guessing" ||
  state.cards.some((card) => card.position === state.turn && card.secret._tag === "Written");

const holdsInvariants = (state: WhoAmIState) =>
  roundTrips(state) && hidesOwnSecret(state) && turnIsOpen(state);

const runScript = (script: ReadonlyArray<Command>) => {
  let state = writing();
  for (const command of script) {
    const intent = { actor: actor(command.player), action: actionFor(state, command) };
    const result = WhoAmI.transition(state, intent, context());
    const next = Result.isSuccess(result) ? result.success.state : state;
    if (next.round < state.round || !holdsInvariants(next)) return false;
    state = next;
  }
  return true;
};

describe("Who Am I properties", () => {
  it("keeps its invariants over any sequence of actions", async () => {
    const scripts = Arbitrary.array(Arbitrary.schema(Command), { maxLength: MAX_SCRIPT_LENGTH });
    await assertProperty(scripts, runScript);
  });
});
