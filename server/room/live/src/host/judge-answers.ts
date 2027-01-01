import { Effect, Option } from "effect";
import { Actor, type JudgeRequest, type JudgeVerdict } from "@partyround/game-sdk";
import { AnswerJudge } from "@partyround/server-room-contract";
import { applyInput } from "./room-apply";
import { RoomStore, type StoredRoom } from "./room-store";

const SERVICE = Actor.cases.Service.make({});

// The room's host pays for the judge from their AI quota.
const ownerOf = (stored: StoredRoom) =>
  stored.record.room.seats.find((seat) => seat.role === "host")?.playerId ?? "";

const withoutJudging = (stored: StoredRoom): StoredRoom => {
  const { judging: _taken, ...record } = stored.record;
  return { ...stored, record };
};

const loaded = Effect.gen(function* () {
  const store = yield* RoomStore;
  return yield* store.load();
});

// The game may have moved on while the judge thought (its clock ran out, say): it refuses a
// verdict it no longer waits for, and that refusal is expected.
const applyVerdict = Effect.fn("applyVerdict")(function* (
  request: JudgeRequest,
  verdict: JudgeVerdict,
) {
  const stored = yield* loaded;
  if (Option.isNone(stored)) return;
  const action = stored.value.definition.judged?.(request.id, verdict);
  if (action === undefined) return;
  yield* applyInput(stored.value, { _tag: "Play", actor: SERVICE, action }).pipe(
    Effect.catchTag("Rejected", () => Effect.void),
  );
});

/**
 * Hands the typed answers waiting in the room to the AI judge and plays each verdict into the
 * game. The requests leave the record first, so an answer is judged once. Returns how many.
 */
export const judgeWaitingAnswers = Effect.fn("judgeWaitingAnswers")(function* () {
  const stored = yield* loaded;
  if (Option.isNone(stored)) return 0;
  const requests = stored.value.record.judging ?? [];
  if (requests.length === 0) return 0;
  const store = yield* RoomStore;
  yield* store.save(withoutJudging(stored.value));
  const judge = yield* AnswerJudge;
  const ownerId = ownerOf(stored.value);
  for (const request of requests) {
    const verdict = yield* judge.judge(request, ownerId);
    yield* applyVerdict(request, verdict);
  }
  return requests.length;
});
