/// <reference types="node" />
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { SqlStorage } from "@cloudflare/workers-types";
import { Effect, Layer, Schema } from "effect";
import { SqliteClient } from "@effect/sql-sqlite-do";
import { TestClock } from "effect/testing";
import type { Room } from "@partyround/schema";
import {
  RoomAlarm,
  RoomConnections,
  RoomResults,
  Viewer,
  type FinalScore,
} from "./room-connections";
import { RoomStore } from "./room-store";

// Adapts node:sqlite to the slice of the Durable Object SqlStorage API the Effect client uses.
const memorySqlStorage = (): SqlStorage => {
  const database = new DatabaseSync(":memory:");
  const exec = (query: string, ...bindings: Array<SQLInputValue>) => {
    const statement = database.prepare(query);
    const columnNames = statement.columns().map((column) => column.name);
    statement.setReturnArrays(true);
    const rows = statement.all(...bindings) as unknown as Array<Array<unknown>>;
    return { columnNames, raw: () => rows[Symbol.iterator](), toArray: () => rows };
  };
  return { exec } as unknown as SqlStorage;
};

export const room = (overrides: Partial<Room> = {}): Room => ({
  id: "room-1",
  code: "ABCD",
  name: "Test room",
  mode: "who-am-i",
  status: "open",
  maxPlayers: 4,
  createdBy: "ana",
  coverImageUrl: null,
  settings: { maxPlayers: 4 },
  ...overrides,
});

export const makeRoomHost = (
  players: ReadonlyArray<string>,
  displays: ReadonlyArray<string> = [],
  // The viewers that asked for protocol 2; everyone else is protocol 1.
  protocol2: ReadonlyArray<string> = [],
) => {
  const viewers = [...players, ...displays];
  const outbox = new Map<string, Array<unknown>>(viewers.map((viewer) => [viewer, []]));
  const alarms: Array<number> = [];
  const connectionTo = (viewer: Viewer, name: string) => ({
    viewer,
    connectionId: `${name}-socket`,
    version: protocol2.includes(name) ? 2 : 1,
    send: (message: string) => void outbox.get(name)?.push(JSON.parse(message)),
  });
  const connections = Layer.succeed(RoomConnections, {
    list: () => [
      ...players.map((playerId) => connectionTo(Viewer.Player({ playerId }), playerId)),
      ...displays.map((displayId) => connectionTo(Viewer.Display({ displayId }), displayId)),
    ],
  });
  const alarm = Layer.succeed(RoomAlarm, { scheduleAt: (at: number) => void alarms.push(at) });
  const results: Array<ReadonlyArray<FinalScore>> = [];
  const keptResults = Layer.succeed(RoomResults, {
    record: (scores) => Effect.sync(() => void results.push(scores)),
  });
  const store = RoomStore.layer.pipe(Layer.provide(SqliteClient.layer({ db: memorySqlStorage() })));
  const layer = Layer.mergeAll(store, connections, alarm, keptResults, TestClock.layer());
  const lastSnapshot = (player: string) =>
    (outbox.get(player) ?? []).findLast(Schema.is(SnapshotShape)) as
      | { readonly room: { readonly _tag: string; readonly game?: unknown } }
      | undefined;
  return { outbox, alarms, results, layer, lastSnapshot };
};

const SnapshotShape = Schema.Struct({ _tag: Schema.Literal("Snapshot") });

export const runIn = <A, E>(layer: Layer.Layer<any>, effect: Effect.Effect<A, E, any>) =>
  Effect.runPromise(Effect.provide(effect, layer) as Effect.Effect<A, E, never>);
