export type GameStatus = "waiting" | "playing" | "paused" | "finished";

export type Game = {
  connectionString: string;
  status: GameStatus;
};
