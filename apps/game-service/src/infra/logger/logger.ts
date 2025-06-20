export const buildLogger = () => ({
  info: (message:string, params?: any) => console.log(`${message}${params ? `:${JSON.stringify(params)}` : ""}`),
  warn: (message:string, params?: any) => console.warn(`${message}${params ? `:${JSON.stringify(params)}` : ""}`),
  error: (message:string, params?: any) => console.error(`${message}${params ? `:${JSON.stringify(params)}` : ""}`),
});

export type Logger = ReturnType<typeof buildLogger>;

