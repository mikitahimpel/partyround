import { Effect } from "effect";
import type { RoomState } from "@partyround/game-sdk";
import {
  WhoAmI,
  WhoAmIClient,
  type GuessOutcome,
  type LastGuess,
  type WhoAmIView,
} from "@partyround/game-who-am-i";
import { openRoom, type Account } from "../front-desk";
import { check, during, failWith } from "../playtest-failed";
import { sit, type Seat } from "../seat";
import { finishGame, gameOf, gather, startGame, type Table } from "../table";

type WhoSeat = Seat<typeof WhoAmI>;
type WhoTable = Table<typeof WhoAmI>;
type Phase = WhoAmIView["_tag"];

const viewOf = (room: RoomState<WhoAmIView>) => gameOf<typeof WhoAmI>(room);

const phaseIs = (phase: Phase) => (room: RoomState<WhoAmIView>) => viewOf(room)?._tag === phase;

const rolesOf = (room: RoomState<WhoAmIView>) => viewOf(room)?.roles ?? [];

const roleNameFor = (holder: WhoSeat) => `Hero of ${holder.name}`;

const seatOf = (seats: ReadonlyArray<WhoSeat>, playerId: string) =>
  Effect.gen(function* () {
    const seat = seats.find((candidate) => candidate.key.playerId === playerId);
    if (seat === undefined) return yield* failWith(`nobody at the table is ${playerId}`);
    return seat;
  });

// A player reads every name but their own until they guess it; the TV, which everyone sees,
// reads only names already guessed.
const checkSecrets = (table: WhoTable, seats: ReadonlyArray<WhoSeat>) =>
  Effect.gen(function* () {
    for (const seat of seats) {
      for (const role of rolesOf(yield* seat.room)) {
        const own = role.createdTo === seat.key.playerId;
        const visible = role.name !== null;
        const holder = yield* seatOf(seats, role.createdTo);
        const shouldSee = !own || role.isGuessed;
        yield* check(
          visible === shouldSee,
          `${seat.name} ${visible ? "sees" : "misses"} the name on ${holder.name}'s card`,
        );
        if (visible)
          yield* check(role.name === roleNameFor(holder), `${holder.name}'s card is wrong`);
      }
    }
    const shown = yield* table.screen.until("the cards", (view) => rolesOf(view.room).length > 0);
    const leaked = rolesOf(shown.room).some((role) => !role.isGuessed && role.name !== null);
    yield* check(!leaked, "the TV shows a name nobody has guessed");
  });

const turnHolder = (room: RoomState<WhoAmIView>) => {
  const view = viewOf(room);
  if (view?._tag !== "Guessing") return undefined;
  return view.roles.find((role) => role.position === view.turn)?.createdTo;
};

/** The guess just made, as the phone's guessing screen gets it from the client model. */
const lastGuessOf = (seat: WhoSeat, room: RoomState<WhoAmIView>) => {
  const view = viewOf(room);
  if (view === undefined) return undefined;
  return WhoAmIClient.project(view, { viewer: seat.key.playerId, seats: room.seats }).lastGuess;
};

const sameGuess = (outcome: GuessOutcome | undefined, expected: Omit<LastGuess, "number">) =>
  outcome?.playerId === expected.playerId &&
  outcome.guess === expected.guess &&
  outcome.isRight === expected.isRight;

const replace = (seats: ReadonlyArray<WhoSeat>, back: WhoSeat) =>
  seats.map((seat) => (seat.key.playerId === back.key.playerId ? back : seat));

/**
 * Who Am I: a host and three guests write each other's cards, then guess in turn. Mid-round a
 * guest drops and reloads, and still cannot read their own card.
 */
export const playWhoAmI = (host: Account) =>
  Effect.gen(function* () {
    const room = yield* openRoom(host, {
      name: "Playtest who am I",
      mode: "who-am-i",
      settings: { maxPlayers: 6 },
    });
    const table = yield* gather(WhoAmI, host, room, ["Ari", "Bo", "Cy"]);
    let seats: ReadonlyArray<WhoSeat> = [table.host, ...table.guests];
    yield* startGame(table);

    for (const seat of seats) yield* seat.until("the cards to write", phaseIs("Writing"));
    for (const seat of seats) {
      const card = rolesOf(yield* seat.room).find((role) => role.createdBy === seat.key.playerId);
      if (card === undefined) return yield* failWith(`${seat.name} has no card to write`);
      const holder = yield* seatOf(seats, card.createdTo);
      yield* seat.play({ _tag: "WriteRole", name: roleNameFor(holder) });
    }
    for (const seat of seats) yield* seat.until("the guessing", phaseIs("Guessing"));
    yield* table.screen.until("the guessing", (view) => phaseIs("Guessing")(view.room));
    yield* checkSecrets(table, seats);

    // The player on turn misses once; someone off turn may not guess at all.
    const firstId = turnHolder(yield* table.host.room) ?? "";
    const first = yield* seatOf(seats, firstId);
    const offTurn = seats.filter((seat) => seat !== first);
    const [waiting, dropper] = offTurn;
    if (waiting === undefined || dropper === undefined) return yield* failWith("too few players");
    const refusal = yield* waiting.playRefused({ _tag: "Guess", guess: roleNameFor(waiting) });
    yield* check(refusal === "NotYourTurn", `an off-turn guess was refused with ${refusal}`);
    yield* first.play({ _tag: "Guess", guess: "Nobody at all" });

    // A miss passes the turn, and every phone says who guessed what and that it was wrong.
    const missed = { playerId: firstId, guess: "Nobody at all", isRight: false };
    for (const seat of seats) {
      yield* seat.until(`${first.name}'s miss and the turn passed`, (state) => {
        const outcome = lastGuessOf(seat, state);
        return turnHolder(state) !== firstId && sameGuess(outcome, missed);
      });
    }

    // A guest drops and reloads mid-round: still seated, still blind to their own card.
    yield* dropper.drop;
    const back = yield* sit(WhoAmI, dropper.name, dropper.key);
    seats = replace(seats, back);
    yield* checkSecrets(table, seats);

    for (let guessed = 0; guessed < seats.length; guessed++) {
      const current = yield* table.host.until("someone on turn", (state) => {
        return turnHolder(state) !== undefined || phaseIs("RoundOver")(state);
      });
      const holderId = turnHolder(current);
      if (holderId === undefined) break;
      const holder = yield* seatOf(seats, holderId);
      yield* holder.play({ _tag: "Guess", guess: roleNameFor(holder) });
      const right = { playerId: holderId, guess: roleNameFor(holder), isRight: true };
      yield* table.host.until(
        `${holder.name}'s card guessed`,
        (state) =>
          rolesOf(state).some((role) => role.createdTo === holderId && role.isGuessed) &&
          sameGuess(lastGuessOf(table.host, state), right),
      );
    }

    for (const seat of seats) yield* seat.until("the round's end", phaseIs("RoundOver"));
    const finalView = yield* table.screen.until("every card", (view) =>
      phaseIs("RoundOver")(view.room),
    );
    const everyCardShown = rolesOf(finalView.room).every(
      (role) => role.isGuessed && role.name !== null,
    );
    yield* check(everyCardShown, "the TV does not show every guessed card");
    yield* checkSecrets(table, seats);
    yield* finishGame({ ...table, host: seats[0] ?? table.host, guests: seats.slice(1) });
    return { roomCode: room.code };
  }).pipe(during("playing Who Am I"));
