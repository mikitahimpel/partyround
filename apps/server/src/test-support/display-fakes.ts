import { Effect, Layer, Option } from "effect";
import type { DisplayPairing } from "@partyround/protocol";
import {
  DisplayRepository,
  DisplayService,
  PairingSecrets,
  type NewDisplay,
  type StoredDisplay,
} from "../lib/modules/display";

const STATUS_BY_TAG = {
  Unpaired: "unpaired",
  Paired: "paired",
  Expired: "expired",
  Revoked: "revoked",
} as const;

const openCodeOf = (display: StoredDisplay) =>
  display.pairing._tag === "Unpaired" ? display.pairing.code : undefined;

const fromNew = (display: NewDisplay): StoredDisplay => ({
  id: display.id,
  tokenHash: display.tokenHash,
  roomCode: null,
  pairedAt: null,
  pairing: { _tag: "Unpaired", code: display.code, expiresAt: display.expiresAt },
});

const withPairing = (display: StoredDisplay, next: DisplayPairing, now: number) => {
  if (next._tag !== "Paired") return { ...display, pairing: next };
  return { ...display, pairing: next, roomCode: next.roomCode, pairedAt: now };
};

export const memoryDisplayRepository = (rows = new Map<string, StoredDisplay>()) =>
  Layer.succeed(DisplayRepository, {
    insert: (display) => Effect.sync(() => void rows.set(display.id, fromNew(display))),
    findById: (id) => Effect.sync(() => Option.fromNullishOr(rows.get(id))),
    findOpenByCode: (code) =>
      Effect.sync(() =>
        Option.fromNullishOr([...rows.values()].find((row) => openCodeOf(row) === code)),
      ),
    listPaired: (roomCode) =>
      Effect.sync(() =>
        [...rows.values()].filter(
          (row) => row.pairing._tag === "Paired" && row.roomCode === roomCode,
        ),
      ),
    replace: (current, next, now) =>
      Effect.sync(() => {
        const stored = rows.get(current.id);
        const sameStatus =
          stored !== undefined &&
          STATUS_BY_TAG[stored.pairing._tag] === STATUS_BY_TAG[current.pairing._tag];
        if (!sameStatus) return false;
        rows.set(current.id, withPairing(stored, next, now));
        return true;
      }),
    expireOpen: (now) =>
      Effect.sync(() => {
        for (const row of rows.values()) {
          const expired = row.pairing._tag === "Unpaired" && row.pairing.expiresAt <= now;
          if (expired) rows.set(row.id, { ...row, pairing: { _tag: "Expired" } });
        }
      }),
  });

const counter = () => {
  let count = 0;
  return () => {
    count++;
    return count;
  };
};

export const scriptedPairingSecrets = (codes: ReadonlyArray<string>) => {
  const nextDisplay = counter();
  const nextCode = counter();
  return Layer.succeed(PairingSecrets, {
    displayId: Effect.sync(() => `display-${nextDisplay()}`),
    code: Effect.sync(() => codes[(nextCode() - 1) % codes.length]!),
    token: Effect.sync(() => `token-${crypto.randomUUID()}`),
    hash: (token) => Effect.succeed(`hash:${token}`),
  });
};

export const memoryDisplayService = (codes: ReadonlyArray<string> = ["K7M2QX", "P4RT9Z"]) =>
  DisplayService.layer.pipe(
    Layer.provide(memoryDisplayRepository()),
    Layer.provide(scriptedPairingSecrets(codes)),
  );
