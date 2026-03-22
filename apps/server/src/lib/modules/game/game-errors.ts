import { Data } from "effect";

export class GameNotFoundError extends Data.TaggedError("GameNotFoundError")<{}> {}
export class GameNotStartedError extends Data.TaggedError("GameNotStartedError")<{}> {}
export class NotEnoughPlayersError extends Data.TaggedError("NotEnoughPlayersError")<{}> {}
export class PlayersNotReadyError extends Data.TaggedError("PlayersNotReadyError")<{}> {}
export class PlayerNotAdminError extends Data.TaggedError("PlayerNotAdminError")<{}> {}
export class PlayerNotFoundError extends Data.TaggedError("PlayerNotFoundError")<{
  readonly userId: string;
}> {}
export class AiGenerationError extends Data.TaggedError("AiGenerationError")<{
  readonly message: string;
  readonly attempt: number;
}> {}
