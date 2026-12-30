import type { StageColorName } from "./color/stage.ts";
import type { MaterialName, ShapeName } from "./material.ts";

type ComponentLook = {
  readonly fill: StageColorName;
  readonly shape: ShapeName | "none";
  readonly material: MaterialName | "none";
  readonly states: ReadonlyArray<string>;
};

/**
 * The pieces both apps are built from, under one name and one set of states, so the web and
 * the TV can be checked against each other. Each platform draws them its own way (the web in
 * `@partyround/ui`, the TV in `@partyround/tvos-ui`) from these values; system controls,
 * dialogs and the system font stay the platform's own.
 */
export const components = {
  /** The ground a screen stands on. */
  stage: { fill: "ground", shape: "none", material: "none", states: [] },
  /** A group of content: a list of rooms, a question. */
  card: { fill: "card", shape: "surface", material: "surface", states: [] },
  /** The one card a screen is built around: the room code, the question on the TV. */
  heroCard: { fill: "card", shape: "hero", material: "raised", states: [] },
  /** Every button. A primary one is a cream face; others are a quiet fill. */
  capsule: {
    fill: "cream",
    shape: "capsule",
    material: "face",
    states: ["rest", "pressed", "disabled"],
  },
  /** An answer A–D: a cream face whose key carries the answer colour. */
  answerTile: {
    fill: "cream",
    shape: "tile",
    material: "face",
    states: ["rest", "pressed", "selected", "locked", "right", "wrong"],
  },
  /** A place at the table: open until someone takes it, then ready. */
  seat: {
    fill: "cardRaised",
    shape: "capsule",
    material: "surface",
    states: ["open", "taken", "ready"],
  },
} as const satisfies Record<string, ComponentLook>;

export type ComponentName = keyof typeof components;
