export type GameStatus = "waiting" | "playing" | "planning" | "paused" | "finished";

export type Game = {
  status: GameStatus;
  activeRound: number | null;
};

export type StartedGame = Omit<Game, "activeRound"> & {
  activeRound: number;
};
