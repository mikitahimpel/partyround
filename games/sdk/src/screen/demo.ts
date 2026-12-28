import type { Seat } from "../seat";

type SeatInput = readonly [playerId: string, name: string];

const DEMO_PLAYERS: ReadonlyArray<SeatInput> = [
  ["p-ana", "Ana"],
  ["p-ben", "Ben"],
  ["p-chloe", "Chloé"],
  ["p-dev", "Dev"],
  ["p-emi", "Emi"],
];

const toSeat = ([playerId, name]: SeatInput, index: number): Seat => ({
  playerId,
  name,
  role: index === 0 ? "host" : "guest",
  presence: "online",
  readiness: "ready",
});

/** The table every demo plays at; game demos refer to these player ids. */
export const demoSeats: ReadonlyArray<Seat> = DEMO_PLAYERS.map(toSeat);

export const demoPlayerIds = demoSeats.map((seat) => seat.playerId);

/**
 * The demo's sample pictures, shipped with every big screen so the demo needs no server. Each
 * has a fixed id in the shape of a real one; a real upload never draws these by chance.
 */
export const demoPictureIds = {
  athens: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a01",
  jupiter: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a02",
  saturn: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a03",
  neptune: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a04",
  mars: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a05",
  frida: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a06",
  bat: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a07",
  curie: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a08",
  kettle: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a09",
} as const;

export type DemoPictureName = keyof typeof demoPictureIds;
