import { Effect, Layer } from "effect";
import type { OwnedRoom } from "@partyround/protocol-display";
import { memoryDatabase } from "@partyround/server-db/testing";
import {
  DisplayRepository,
  DisplayService,
  LinkedHosts,
  OpenRoomRepository,
  PairingSecrets,
} from "../index";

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

export interface FakeHost {
  readonly name: string;
  readonly rooms: ReadonlyArray<OwnedRoom>;
}

/** Hosts by user id; a host the map does not know has no rooms and an empty name. */
export const fakeLinkedHosts = (hosts: Readonly<Record<string, FakeHost>> = {}) =>
  Layer.succeed(LinkedHosts, {
    name: (userId) => Effect.succeed(hosts[userId]?.name ?? ""),
    rooms: (userId) => Effect.succeed(hosts[userId]?.rooms ?? []),
  });

/** The display repositories on a migrated in-memory D1, so tests run the real SQL. */
export const memoryDisplayRepositories = () =>
  Layer.mergeAll(DisplayRepository.layer, OpenRoomRepository.layer).pipe(
    Layer.provide(memoryDatabase()),
  );

export const memoryDisplayService = (
  codes: ReadonlyArray<string> = ["K7M2QX", "P4RT9Z"],
  hosts: Readonly<Record<string, FakeHost>> = {},
) =>
  DisplayService.layer.pipe(
    Layer.provide(memoryDisplayRepositories()),
    Layer.provide(scriptedPairingSecrets(codes)),
    Layer.provide(fakeLinkedHosts(hosts)),
  );
