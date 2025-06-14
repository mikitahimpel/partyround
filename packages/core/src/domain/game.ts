import { Player } from "./player";
import { Round } from "./round";

export type GameStatus = "waiting" | "playing" | "paused" | "finished";

export type Game = {
  id: string;
  connectionString: string;
  players: Player[];
  rounds: Round[];
  status: GameStatus;
};
