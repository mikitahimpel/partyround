import { Array, Order } from "effect";
import { LOCK_POINTS, SENDER_FIRST_CLUE_BONUS, SENDER_POINTS_PER_CORRECT_GUESSER } from "../rules";
import type { Award, Lock, Score, Standing } from "../schema/state";

export const lockPoints = (lock: Lock) => (lock.correct ? LOCK_POINTS[lock.afterClue] : 0);

export const senderPoints = (locks: ReadonlyArray<Lock>) => {
  const correct = locks.filter((lock) => lock.correct);
  if (correct.length === 0) return 0;
  const earlyLock = correct.some((lock) => lock.afterClue === 1);
  const bonus = earlyLock ? SENDER_FIRST_CLUE_BONUS : 0;
  return correct.length * SENDER_POINTS_PER_CORRECT_GUESSER + bonus;
};

const guesserPoints = (playerId: string, locks: ReadonlyArray<Lock>) => {
  const lock = locks.find((candidate) => candidate.playerId === playerId);
  return lock === undefined ? 0 : lockPoints(lock);
};

export const awardRound = (
  order: ReadonlyArray<string>,
  senderId: string,
  locks: ReadonlyArray<Lock>,
): ReadonlyArray<Award> =>
  order.map((playerId) => ({
    playerId,
    points: playerId === senderId ? senderPoints(locks) : guesserPoints(playerId, locks),
  }));

const awardFor = (awards: ReadonlyArray<Award>, playerId: string) =>
  awards.find((award) => award.playerId === playerId)?.points ?? 0;

export const addAwards = (
  scores: ReadonlyArray<Score>,
  awards: ReadonlyArray<Award>,
): ReadonlyArray<Score> =>
  scores.map((score) => ({ ...score, points: score.points + awardFor(awards, score.playerId) }));

const byPointsDescending = Order.mapInput(Order.flip(Order.Number), (score: Score) => score.points);

const rankOf = (scores: ReadonlyArray<Score>, score: Score) =>
  1 + scores.filter((other) => other.points > score.points).length;

export const rankStandings = (scores: ReadonlyArray<Score>): ReadonlyArray<Standing> =>
  Array.sort(scores, byPointsDescending).map((score) => ({
    ...score,
    rank: rankOf(scores, score),
  }));

export const zeroScores = (order: ReadonlyArray<string>): ReadonlyArray<Score> =>
  order.map((playerId) => ({ playerId, points: 0 }));
