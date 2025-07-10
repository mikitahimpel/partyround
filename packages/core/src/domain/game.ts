export type GameStatus =
  | "waiting"
  | "playing"
  | "planning"
  | "paused"
  | "finished"
  | "round-ended";

export type Game = {
  status: GameStatus;
  activeRound: number | null;
  activeRolePosition: number | null;
};

export type StartedGame = {
  status: Exclude<GameStatus, "waiting">;
  activeRound: number;
  activeRolePosition: number;
};
