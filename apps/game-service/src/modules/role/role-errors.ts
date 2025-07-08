export class CannotUpdateRoleError extends Error {
  constructor() {
    super('Cannot update role');
    this.name = "CannotUpdateRoleError";
  }
}

export class RoleOutOfTurnError extends Error {
  constructor() {
    super("Role is out of turn");
    this.name = "RoleOutOfTurnError";
  }
}

export class IncorrectRoleGuessError extends Error {
  constructor() {
    super("Incorrect role guess");
    this.name = "IncorrectRoleGuessError";
  }
}

export class AllRolesAreGuessedError extends Error {
  constructor() {
    super("All roles are guessed");
    this.name = "AllRolesAreGuessedError";
  }
}