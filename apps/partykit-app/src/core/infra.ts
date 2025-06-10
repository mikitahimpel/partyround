import type * as Party from "partykit/server";

export type Logger = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  info: (message: string, ...args: any[]) => void;
  error: (message: string) => void;
  warn: (message: string) => void;
};

export type Storage = Pick<Party.Storage, "get" | "list" | "delete" | "put">;

export type CoreStorage = Party.Storage;
