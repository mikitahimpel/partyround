export type GameStatus = "waiting" | "playing" | "paused" | "finished";

export type Game = {
  status: GameStatus;
};
