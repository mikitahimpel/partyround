export type Role = {
  createdBy: string;
  createdTo: string;
  name: string | null;
};

export type SettledRole = Omit<Role, "name"> & { name: string };
