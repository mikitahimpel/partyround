import { Duration, Effect, Match, Option, Schedule } from "effect";
import type { DisplayPairing, DisplayRegistration } from "@partyround/protocol-display";
import { credentialsOfRegistration, type DisplayCredentials } from "./display-credentials";
import { PairingInput } from "./pairing-state";

// The code is on screen and a host is typing it now: answer within a breath.
export const UNPAIRED_POLL_MS = 2_000;
// Paired, the socket carries the room; this slower poll still notices a revoke made while the
// socket was down.
export const PAIRED_POLL_MS = 15_000;
// Linked to a host, the TV moves to the room they open on their phone: soon enough to feel
// like it followed them.
export const FOLLOW_POLL_MS = 5_000;
// Long enough to read "this screen was disconnected" before a fresh code replaces it.
export const REVOKED_NOTICE_MS = 5_000;
export const POLL_RETRY_BASE_MS = 1_000;
export const POLL_RETRY_MAX_MS = 30_000;

export interface PairingCalls<E> {
  readonly register: Effect.Effect<DisplayRegistration, E>;
  // `None` when the server no longer knows this display, so it registers again.
  readonly pairing: (
    display: DisplayCredentials,
  ) => Effect.Effect<Option.Option<DisplayPairing>, E>;
}

export interface PairingLoopOptions<E> {
  readonly calls: PairingCalls<E>;
  readonly stored: Option.Option<DisplayCredentials>;
  readonly emit: (input: PairingInput) => Effect.Effect<unknown>;
}

const capRetryDelay = ({ duration }: { readonly duration: Duration.Duration }) =>
  Effect.succeed(Duration.min(duration, Duration.millis(POLL_RETRY_MAX_MS)));

// A display waits for the network as long as it is switched on.
export const pollRetrySchedule = Schedule.exponential(Duration.millis(POLL_RETRY_BASE_MS)).pipe(
  Schedule.jittered,
  Schedule.modifyDelay(capRetryDelay),
);

// The schedule never stops, so no failure is left once it returns.
const retryForever = <A, E>(effect: Effect.Effect<A, E>) =>
  effect.pipe(Effect.retry(pollRetrySchedule), Effect.orDie);

const makePairingLoop = <E>({ calls, emit }: PairingLoopOptions<E>) => {
  const register = retryForever(calls.register).pipe(
    Effect.tap((registration) => emit(PairingInput.Registered({ registration }))),
    Effect.map(credentialsOfRegistration),
  );

  const renew = (): Effect.Effect<never> =>
    emit(PairingInput.Renew()).pipe(Effect.andThen(register), Effect.flatMap(follow));

  const pollAgain = (display: DisplayCredentials, delayMs: number) =>
    Effect.sleep(delayMs).pipe(Effect.andThen(Effect.suspend(() => follow(display))));

  const next = (display: DisplayCredentials, pairing: DisplayPairing): Effect.Effect<never> =>
    Match.valueTags(pairing, {
      Unpaired: () => pollAgain(display, UNPAIRED_POLL_MS),
      Paired: ({ owner }) =>
        pollAgain(display, owner === undefined ? PAIRED_POLL_MS : FOLLOW_POLL_MS),
      // Someone may be choosing a room on the TV or opening one on a phone right now.
      Linked: () => pollAgain(display, UNPAIRED_POLL_MS),
      Expired: () => renew(),
      Revoked: () => Effect.sleep(REVOKED_NOTICE_MS).pipe(Effect.andThen(renew())),
    });

  const answered = (display: DisplayCredentials, pairing: DisplayPairing) =>
    emit(PairingInput.Polled({ display, pairing })).pipe(Effect.andThen(next(display, pairing)));

  const follow = (display: DisplayCredentials): Effect.Effect<never> =>
    retryForever(calls.pairing(display)).pipe(
      Effect.flatMap(
        Option.match({ onNone: renew, onSome: (pairing) => answered(display, pairing) }),
      ),
    );

  const resume = (display: DisplayCredentials) =>
    emit(PairingInput.Resume({ display })).pipe(Effect.andThen(follow(display)));

  return { register, follow, resume };
};

export const runPairingLoop = <E>(options: PairingLoopOptions<E>): Effect.Effect<never> => {
  const loop = makePairingLoop(options);
  return Option.match(options.stored, {
    onNone: () => loop.register.pipe(Effect.flatMap(loop.follow)),
    onSome: loop.resume,
  });
};
