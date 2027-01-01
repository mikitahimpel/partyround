import { defineClient, findSeat, type ClientContext } from "@partyround/game-sdk";
import type { Role } from "@partyround/schema";
import { WhoAmI } from "./definition";
import type { WhoAmIView } from "./view";

export interface WhoAmIModel {
  readonly phase: WhoAmIView["_tag"];
  readonly round: number;
  readonly roles: ReadonlyArray<Role>;
  readonly guessedCount: number;
  readonly turnRole: Role | undefined;
  readonly isMyTurn: boolean;
  readonly hasWritten: boolean;
  /** Authors whose card is written, including cards whose name is hidden from the viewer. */
  readonly writers: ReadonlyArray<string>;
  /** How the guess just made went, to show under the guessing field; undefined before any. */
  readonly lastGuess: GuessOutcome | undefined;
  /** Until when the round's results stay up before the host's plain Next round goes. */
  readonly heldUntil?: number | undefined;
}

export interface GuessOutcome {
  /** The round's guess count: a new number is a new guess to show. */
  readonly number: number;
  readonly playerId: string;
  readonly playerName: string;
  /** Left out when it names a role still hidden from the viewer. */
  readonly guess: string | undefined;
  readonly isRight: boolean;
  /** Whether the viewer made the guess. */
  readonly isMine: boolean;
}

const outcomeOf = (view: WhoAmIView, context: ClientContext): GuessOutcome | undefined => {
  const last = view._tag === "Writing" ? undefined : view.lastGuess;
  if (last === undefined) return undefined;
  return {
    number: last.number,
    playerId: last.playerId,
    guess: last.guess,
    isRight: last.isRight,
    playerName: findSeat(context.seats, last.playerId)?.name ?? last.playerId,
    isMine: last.playerId === context.viewer,
  };
};

const byPosition = (left: Role, right: Role) => left.position - right.position;

const turnOf = (view: WhoAmIView, roles: ReadonlyArray<Role>) =>
  view._tag === "Guessing" ? roles.find((role) => role.position === view.turn) : undefined;

const writersOf = (view: WhoAmIView): ReadonlyArray<string> =>
  view._tag === "Writing"
    ? view.roles.filter((role) => role.written).map((role) => role.createdBy)
    : view.roles.map((role) => role.createdBy);

export const projectWhoAmIClient = (view: WhoAmIView, context: ClientContext): WhoAmIModel => {
  const roles = [...view.roles].sort(byPosition);
  const turnRole = turnOf(view, roles);
  const writers = writersOf(view);
  return {
    phase: view._tag,
    round: view.round,
    roles,
    guessedCount: roles.filter((role) => role.isGuessed).length,
    turnRole,
    isMyTurn: turnRole?.createdTo === context.viewer,
    hasWritten: writers.includes(context.viewer),
    writers,
    lastGuess: outcomeOf(view, context),
    heldUntil: view._tag === "RoundOver" ? view.heldUntil : undefined,
  };
};

export const WhoAmIClient = defineClient(WhoAmI, projectWhoAmIClient);
