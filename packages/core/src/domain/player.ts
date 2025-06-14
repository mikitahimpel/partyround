export type Player = {
  name: string;
  userId: string;
  isAdmin: boolean;
  status: PlayerStatus;
};

export type PlayerStatus = "connected" | "disconnected";
