export type Player = {
  userId: string;
  isAdmin: boolean;
  status: PlayerStatus;
};

export type PlayerStatus = "not ready" | "ready" | "disconnected";
