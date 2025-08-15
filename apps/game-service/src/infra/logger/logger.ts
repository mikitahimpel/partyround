export const buildLogger = () => ({
  info: (message:string, params?: unknown) => console.log(`${message}${params ? `:${JSON.stringify(params)}` : ""}`),
  warn: (message:string, params?: unknown) => console.warn(`${message}${params ? `:${JSON.stringify(params)}` : ""}`),
  error: (message:string, params?: unknown) => console.error(`${message}${params ? `:${JSON.stringify(params)}` : ""}`),
});

export type Logger = ReturnType<typeof buildLogger>;

