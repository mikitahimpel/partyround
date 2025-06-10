export type Player = {
  name: string;
  userId: string;
  isAdmin: boolean;
  status: PlayerStatus;
};

export type PlayerStatus = "connected" | "disconnected";

export type Round = {
  roles: Role[];
};

export type Role = {
  playerId: string;
  name: string;
};

export type GameStatus = "waiting" | "playing" | "paused" | "finished";

export type Game = {
  id: string;
  connectionString: string;
  players: Player[];
  rounds: Round[];
  status: GameStatus;
};
