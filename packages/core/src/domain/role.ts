export type Role = {
  createdBy: string;
  createdTo: string;
  name: string | null;
  position: number;
  round: number;
  isGuessed: boolean;
};

export type SettledRole = Omit<Role, "name"> & { name: string };
