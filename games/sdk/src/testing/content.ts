import { Arbitrary, Result } from "effect";
import type { GameContent } from "../content";
import type { GameContext, GameDefinition } from "../game-definition";
import type { Actor } from "../seat";

const HOST_ID = "host";

export const HOST_ACTOR: Actor = { _tag: "Player", playerId: HOST_ID, role: "host" };

export const packsOf = <Content>(content: GameContent<string, Content, unknown, unknown>) =>
  Arbitrary.schema(content.content);

// Runs a pack's setup actions through the game as the host and reports whether every one of them
// was accepted, the same way a room loads a pack.
export const configuresCleanly = <Content, Settings, State, Action>(options: {
  readonly content: GameContent<string, Content, Settings, Action>;
  readonly definition: GameDefinition<string, any, State, Action, any, any, any>;
  readonly initial: State;
  readonly context: GameContext;
  readonly settings: Settings;
}) => {
  return (pack: Content): boolean => {
    let state = options.initial;
    for (const action of options.content.toConfigure(pack, options.settings)) {
      const intent = { actor: HOST_ACTOR, action };
      const result = options.definition.transition(state, intent, options.context);
      if (Result.isFailure(result)) return false;
      state = result.success.state;
    }
    return true;
  };
};
