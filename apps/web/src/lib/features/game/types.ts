export type PlayerStatus = "connected" | "disconnected";

export interface Player {
  userId: string;
  status: PlayerStatus;
  isAdmin: boolean;
}
