export class RoleNotFoundError extends Error {
  constructor() {
    super('Role not found');
    this.name = "RoleNotFoundError";
  }
}

export class RoleOutOfTurnError extends Error {
  constructor() {
    super("Role is out of turn");
    this.name = "RoleOutOfTurnError";
  }
}
