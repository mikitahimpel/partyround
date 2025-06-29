export class PlayerNotAdminError extends Error {
  name = "PlayerNotAdminError";
  constructor() {
    super("Player is not admin");
  }
}

export class PlayerNotFoundError extends Error {
  name = "PlayerNotFoundError";
  constructor() {
    super("Player not found");
  }
}
export class NotEnoughPlayersError extends Error {
  name = "NotEnoughPlayersError";
  constructor() {
    super("Not enough players to start game");
  }
}

export class PlayersNotReadyError extends Error {
  name = "PlayersNotReadyError";
  constructor() {
    super("Players are not ready");
  }
}

export class GameNotFoundError extends Error {
  name = "GameNotFoundError";
  constructor() {
    super("Game not found");
  }
} 

export class FailedToCreateGameError extends Error {
  name = "FailedToCreateGameError";
  constructor() {
    super("Failed to create game");
  }
}

export class GameNotStartedError extends Error {
  name = "GameNotStartedError";
  constructor() {
    super("Game is not in playing status");
  }
}
