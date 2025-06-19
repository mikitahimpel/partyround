export type PlayerStatus = "connected" | "disconnected";

export interface Player {
  name: string;
  status: PlayerStatus;
}
