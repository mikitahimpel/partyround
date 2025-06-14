export type Logger = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  info: (message: string, ...args: any[]) => void;
  error: (message: string) => void;
  warn: (message: string) => void;
};

export type Storage = Pick<DurableObjectStorage, "get" | "list" | "delete" | "put">;

export type CoreStorage = DurableObjectStorage;
