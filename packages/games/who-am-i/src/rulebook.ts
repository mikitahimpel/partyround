import { type GameRulebook, ROOM_MAX_PLAYERS } from "@partyround/game-core";
import { MIN_PLAYERS } from "./transition";

const RULES = `# Who Am I

The classic forehead game, on phones. Everyone carries a secret role that all the other players
can see, and tries to work out who they are.

## How a round goes

1. **Writing.** Every player writes a role for the player next to them: a famous person, a
   character, an animal, an object, whatever fits the group. A prepared pack offers a themed
   list of roles to pick from.
2. **Guessing.** Players take turns. On your turn you ask the group yes/no questions out loud
   ("Am I alive?", "Am I a cartoon?") and then type a guess. Everyone except you sees your role
   on their phone.
3. A right guess reveals your role and you are done; a wrong guess passes the turn.
4. The round ends when every role is guessed. The host can start another round.

## Good roles

- Known to the whole group: check the audience's age, country and language.
- Guessable with yes/no questions in a few minutes; avoid obscure or near-duplicate names.
- Keep a theme together (movie villains, scientists, office life) and add a short hint for the
  harder ones.
`;

export const WhoAmIRulebook: GameRulebook = {
  title: "Who Am I",
  summary:
    "Each player gets a secret role everyone else can see, asks yes/no questions on their " +
    "turn and guesses who they are.",
  players: { min: MIN_PLAYERS, max: ROOM_MAX_PLAYERS },
  rules: RULES,
};
