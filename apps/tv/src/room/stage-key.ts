import { type GameStage, RoomStage } from "../display/tv-screen.ts";

const gameKey = (game: GameStage) => `${game._tag}:${game.view._tag}`;

/**
 * Names the moment on screen. A new key plays the stage transition; the same key (a player
 * answering, a clue arriving) updates the stage in place.
 */
export const stageKeyOf = RoomStage.$match({
  Waiting: () => "waiting",
  Lobby: () => "lobby",
  Starting: () => "starting",
  Playing: ({ game }) => `playing:${gameKey(game)}`,
  Finished: ({ game }) => `finished:${gameKey(game)}`,
});
