/**
 * How a game is played, in words: the room's player limits and the rules as markdown. Shown to
 * people choosing a game and to AI assistants (MCP) preparing content for one.
 */
export interface GameRulebook {
  readonly title: string;
  /** One or two sentences: what the players do and how they win. */
  readonly summary: string;
  /** How many play; a host who only presents (see the game's `host`) comes on top. */
  readonly players: { readonly min: number; readonly max: number };
  readonly rules: string;
}

// A room seats at most this many players (`maxPlayers` in the room payload); games without a
// tighter limit of their own use it.
export const ROOM_MAX_PLAYERS = 20;
