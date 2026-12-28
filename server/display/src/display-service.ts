import { Clock, Context, Effect, Layer, Option } from "effect";
import type {
  DisplayPairing,
  DisplayRegistration,
  PairedDisplay,
} from "@partyround/protocol-display";
import { DisplayNotFoundError, PairingCodeNotFoundError, PairingRejected } from "./display-errors";
import { DisplayRepository, type StoredDisplay } from "./display-repository";
import { PairingInput, transitionPairing } from "./pairing-machine";
import { PairingSecrets } from "./pairing-secrets";

// Long enough to walk from the TV to a phone and type six characters.
export const PAIRING_CODE_TTL_MS = 10 * 60 * 1000;
// Codes are random; more than a few collisions in a row means something is wrong.
const MAX_CODE_ATTEMPTS = 5;

const raced = new PairingRejected({
  reason: "AlreadyPaired",
  message: "The display changed while it was being updated",
});

const toPairedDisplay = (display: StoredDisplay): PairedDisplay => ({
  displayId: display.id,
  pairedAt: display.pairedAt ?? 0,
});

const belongsTo = (display: StoredDisplay, roomCode: string) => display.roomCode === roomCode;

const isPairedTo = (pairing: DisplayPairing, roomCode: string) =>
  pairing._tag === "Paired" && pairing.roomCode === roomCode;

export class DisplayService extends Context.Service<DisplayService>()("DisplayService", {
  make: Effect.gen(function* () {
    const repository = yield* DisplayRepository;
    const secrets = yield* PairingSecrets;

    const freeCode = Effect.fn("DisplayService.freeCode")(function* () {
      for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
        const code = yield* secrets.code;
        const taken = yield* repository.findOpenByCode(code);
        if (Option.isNone(taken)) return code;
      }
      return yield* Effect.die(new Error("No free pairing code"));
    });

    const advance = Effect.fn("DisplayService.advance")(function* (
      display: StoredDisplay,
      input: PairingInput,
    ) {
      const next = yield* Effect.fromResult(transitionPairing(display.pairing, input));
      if (next === display.pairing) return next;
      const now = yield* Clock.currentTimeMillis;
      const replaced = yield* repository.replace(display, next, now);
      if (!replaced) return yield* raced;
      return next;
    });

    const authenticated = Effect.fn("DisplayService.authenticated")(function* (
      displayId: string,
      token: string,
    ) {
      const found = yield* repository.findById(displayId);
      const tokenHash = yield* secrets.hash(token);
      const matches = Option.filter(found, (display) => display.tokenHash === tokenHash);
      if (Option.isNone(matches)) return yield* new DisplayNotFoundError({ displayId });
      return matches.value;
    });

    const ownedBy = Effect.fn("DisplayService.ownedBy")(function* (
      roomCode: string,
      displayId: string,
    ) {
      const found = yield* repository.findById(displayId);
      const owned = Option.filter(found, (display) => belongsTo(display, roomCode));
      if (Option.isNone(owned)) return yield* new DisplayNotFoundError({ displayId });
      return owned.value;
    });

    const register = Effect.fn("DisplayService.register")(function* () {
      const now = yield* Clock.currentTimeMillis;
      yield* repository.expireOpen(now);
      const id = yield* secrets.displayId;
      const token = yield* secrets.token;
      const tokenHash = yield* secrets.hash(token);
      const code = yield* freeCode();
      const expiresAt = now + PAIRING_CODE_TTL_MS;
      yield* repository.insert({ id, tokenHash, code, expiresAt, createdAt: now });
      const pairing = { _tag: "Unpaired", code, expiresAt } as const;
      return { displayId: id, token, pairing } satisfies DisplayRegistration;
    });

    const pairing = Effect.fn("DisplayService.pairing")(function* (
      displayId: string,
      token: string,
    ) {
      const display = yield* authenticated(displayId, token);
      const now = yield* Clock.currentTimeMillis;
      return yield* advance(display, PairingInput.Tick({ now }));
    });

    const pair = Effect.fn("DisplayService.pair")(function* (roomCode: string, code: string) {
      const found = yield* repository.findOpenByCode(code);
      if (Option.isNone(found)) return yield* new PairingCodeNotFoundError({ code });
      const now = yield* Clock.currentTimeMillis;
      yield* advance(found.value, PairingInput.Claim({ roomCode, now }));
      return { displayId: found.value.id, pairedAt: now } satisfies PairedDisplay;
    });

    const list = Effect.fn("DisplayService.list")(function* (roomCode: string) {
      const displays = yield* repository.listPaired(roomCode);
      return displays.map(toPairedDisplay);
    });

    const revoke = Effect.fn("DisplayService.revoke")(function* (
      roomCode: string,
      displayId: string,
    ) {
      const display = yield* ownedBy(roomCode, displayId);
      yield* advance(display, PairingInput.Revoke());
    });

    const authorize = Effect.fn("DisplayService.authorize")(function* (
      roomCode: string,
      displayId: string,
      token: string,
    ) {
      const display = yield* authenticated(displayId, token);
      if (isPairedTo(display.pairing, roomCode)) return;
      return yield* new PairingRejected({ reason: "NotPaired", message: "Display not paired" });
    });

    return { register, pairing, pair, list, revoke, authorize };
  }),
}) {
  static readonly layer = Layer.effect(DisplayService, DisplayService.make);
}
