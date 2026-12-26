import { seededRandom, shuffle } from "@partyround/game-core";
import { CANDIDATES_PER_ROUND, GRID_SIZE } from "../rules";
import type { Round, Table } from "../schema/state";

export const totalRounds = (table: Table) => table.order.length * table.cycles;

export const isLastRound = (table: Table, round: Round) => round.number >= totalRounds(table);

export const senderFor = (order: ReadonlyArray<string>, roundNumber: number) =>
  order[(roundNumber - 1) % order.length] ?? "";

export const dealRound = (table: Table, roundNumber: number, seed: number): Round => {
  const random = seededRandom(seed);
  const candidates = shuffle(table.deck.candidates, random).slice(0, CANDIDATES_PER_ROUND);
  const targetIndex = Math.floor(random() * CANDIDATES_PER_ROUND);
  const grid = shuffle(table.deck.clues, random).slice(0, GRID_SIZE);
  return {
    number: roundNumber,
    senderId: senderFor(table.order, roundNumber),
    candidates,
    targetIndex,
    grid,
  };
};

export const targetWord = (round: Round) => round.candidates[round.targetIndex] ?? "";
