import { Schema } from "effect";
import { displaySnapshot, makeDisplayEventSchema } from "../display/display-event";
import { projectDisplayView } from "../display/display-view";
import type { AnyGameDefinition } from "../game-definition";

const DISPLAY_SEATS = [
  { playerId: "ana", name: "Ana", role: "host", presence: "online", readiness: "ready" },
] as const;

// What a display receives on the wire for a game in this state, decoded back to plain JSON.
export const displayWireFor = (definition: AnyGameDefinition, game: unknown): unknown => {
  const schema = Schema.fromJsonString(makeDisplayEventSchema(definition.schemas.displayView));
  const room = { _tag: "Playing", seats: DISPLAY_SEATS, game } as const;
  const event = displaySnapshot(projectDisplayView(definition, room, undefined));
  return JSON.parse(Schema.encodeSync(schema)(event));
};

const childrenOf = (value: unknown): ReadonlyArray<unknown> => {
  if (Array.isArray(value)) return value;
  if (typeof value === "object" && value !== null) return Object.values(value);
  return [];
};

export const wireKeys = (value: unknown): ReadonlyArray<string> => {
  const own = typeof value === "object" && value !== null && !Array.isArray(value);
  const keys = own ? Object.keys(value) : [];
  return [...keys, ...childrenOf(value).flatMap(wireKeys)];
};

export const wireStrings = (value: unknown): ReadonlyArray<string> => {
  if (typeof value === "string") return [value];
  return childrenOf(value).flatMap(wireStrings);
};
