import { Result } from "effect";
import { Actor } from "@partyround/game-sdk";
import {
  Board,
  BoardAction as BoardActionSchema,
  boardActions,
  BoardClient,
  type BoardAction,
  type BoardPhoneModel,
  type BoardState,
} from "@partyround/game-board";
import { previewSeats } from "./preview-players";

// The previews play the real game, so every screen shows a state the rules can reach. Alice
// hosts; Bob, Cara and Dan play.
const HOST = "alice";
export const BOARD_PLAYER = "bob";
const PLAYERS = previewSeats.slice(0, 4).map((seat) => seat.playerId);
const SEED = 3;
// Timers start when the module loads, so a screenshot shows them counting, not at zero.
const STARTED_AT = Date.now();

const contextAt = (offset: number) => ({ now: STARTED_AT + offset, seed: SEED, players: PLAYERS });

const actorOf = (playerId: string) =>
  Actor.cases.Player.make({ playerId, role: playerId === HOST ? "host" : "guest" });

const CLOCK = Actor.cases.Timer.make({});

const buzzersOpen = (at: number) => BoardActionSchema.cases.BuzzersOpen.make({ at });

const act = (state: BoardState, playerId: string, action: BoardAction, offset = 0) =>
  Result.getOrThrow(
    Board.transition(state, { actor: actorOf(playerId), action }, contextAt(offset)),
  ).state;

const tick = (state: BoardState, action: BoardAction) =>
  Result.getOrThrow(Board.transition(state, { actor: CLOCK, action }, contextAt(0))).state;

const modelFor = (state: BoardState, viewer: string): BoardPhoneModel =>
  BoardClient.project(Board.projectPlayer(state, viewer), { viewer, seats: previewSeats });

const setup = Board.initial({}, contextAt(0));
const picking = act(setup, HOST, boardActions.begin());
const chooser = picking._tag === "Picking" ? picking.table.chooserId : BOARD_PLAYER;
const scored = (() => {
  const read = act(picking, HOST, boardActions.pick({ theme: 1, row: 3 }));
  const open = read._tag === "Reading" ? tick(read, buzzersOpen(read.opensAt)) : read;
  const answering = act(open, "cara", boardActions.buzz());
  const revealed = act(answering, HOST, boardActions.judge(true));
  // The preview moves on at once, as a host holding the button down does.
  return act(revealed, HOST, boardActions.continueEarly());
})();

const reading = act(scored, HOST, boardActions.pick({ theme: 4, row: 2 }));
const buzzing = reading._tag === "Reading" ? tick(reading, buzzersOpen(reading.opensAt)) : reading;
const answering = act(buzzing, BOARD_PLAYER, boardActions.buzz());
const revealed = act(answering, HOST, boardActions.judge(true));
const gifting = act(scored, HOST, boardActions.pick({ theme: 2, row: 2 }));
const bidding = act(scored, HOST, boardActions.pick({ theme: 0, row: 4 }));
const unanswered =
  buzzing._tag === "Buzzing"
    ? tick(buzzing, BoardActionSchema.cases.BuzzWindowClosed.make({ at: buzzing.closesAt }))
    : buzzing;
// The second round doubles the values, so its grid shows four-digit squares.
const secondRound = act(scored, HOST, boardActions.endRound());
// Only Cara scored, so she is the one finalist.
const FINALIST = "cara";
const FINAL_WAGER = 300;
const finalWagers = act(act(scored, HOST, boardActions.endRound()), HOST, boardActions.endRound());
const finalAnswers = act(finalWagers, FINALIST, boardActions.wager(FINAL_WAGER));
const finalJudging = act(finalAnswers, FINALIST, boardActions.answerFinal("Mercury"));
const finished = act(finalJudging, HOST, boardActions.judgeFinal(true));

export const boardSetup = modelFor(setup, HOST);
export const boardSetupGuest = modelFor(setup, BOARD_PLAYER);
export const boardPicking = modelFor(picking, chooser);
export const boardPickingHost = modelFor(scored, HOST);
// The longest theme names a real board has (40 characters), so the grid shows how it carries
// them: whole in a phone's rows, three lines in a wider screen's columns.
const LONG_THEMES = [
  "История Нового времени и великих открытий",
  "Кино и сериалы девяностых и нулевых годов",
  "Кухни народов мира: от Японии до Перу",
  "Слова, которые мы произносим неправильно",
  "Спорт",
];
const withLongThemes = (model: BoardPhoneModel): BoardPhoneModel => {
  if (model._tag !== "Picking") return model;
  const themes = model.grid.themes.map((theme, index) => ({
    ...theme,
    title: LONG_THEMES[index] ?? theme.title,
  }));
  return { ...model, grid: { ...model.grid, themes } };
};
export const boardPickingLongThemes = withLongThemes(boardPickingHost);
export const boardPickingSecondRound = modelFor(secondRound, BOARD_PLAYER);
/** Back on the board after one cell, as the player who answered it right. */
export const boardPickingAfterCell = modelFor(scored, "cara");
export const boardReading = modelFor(reading, BOARD_PLAYER);
export const boardReadingHost = modelFor(reading, HOST);
export const boardOpenHost = modelFor(buzzing, HOST);
export const boardBuzzing = modelFor(buzzing, BOARD_PLAYER);
export const boardJudging = modelFor(answering, HOST);
export const boardAnswering = modelFor(answering, BOARD_PLAYER);
export const boardRevealed = modelFor(revealed, HOST);
export const boardGifting = modelFor(gifting, HOST);
export const boardBidding = modelFor(bidding, BOARD_PLAYER);
export const boardUnanswered = modelFor(unanswered, HOST);
export const boardFinalWager = modelFor(finalWagers, FINALIST);
export const boardFinalAnswer = modelFor(finalAnswers, FINALIST);
export const boardFinalJudging = modelFor(finalJudging, HOST);
export const boardFinished = modelFor(finished, BOARD_PLAYER);
