export class ConnectionNotAllowedError extends Error {
  name = "ConnectionNotAllowedError";
  constructor() {
    super("Game is not in waiting status. Cannot connect at this time.");
  }
} 