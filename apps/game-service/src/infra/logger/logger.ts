export const buildLogger = () => console;

export type Logger = ReturnType<typeof buildLogger>;
