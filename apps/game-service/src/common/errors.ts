export class UnknownError extends Error {
  name = "UnknownError";
  constructor(message?: string) {
    super(message || "Unknown error occurred");
  }
}

export class DatabaseError extends Error {
  name = "DatabaseError";
  constructor(message?: string) {
    super(message || "Database error occurred");
  }
}

export function createDatabaseError(error: unknown) {
  if (error instanceof Error) {
    return new DatabaseError(error.message);
  }
  return new UnknownError();
}
