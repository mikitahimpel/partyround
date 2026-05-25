<script lang="ts">
  import type { Snippet } from "svelte";
  import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";
  import type {
    Player,
    Role,
    QuizQuestion,
    QuizAnswer,
    QuizTeam,
    Game,
  } from "@partyround/schema";
  import {
    setPlayersContext,
    setGameStateContext,
    setRolesContext,
    setQuestionsContext,
    setAnswersContext,
    setTeamsContext,
    setActionsContext,
    type PlayersContext,
    type GameStateContext,
    type RolesContext,
    type QuestionsContext,
    type AnswersContext,
    type TeamsContext,
  } from "$lib/modules/game/core";
  import {
    createTestCollection,
    createSingleResultTestCollection,
  } from "./create-test-collection";

  export type GameTestSeed = {
    userId?: string;
    players?: ReadonlyArray<Player>;
    gameState?: Game | null;
    roles?: ReadonlyArray<Role>;
    questions?: ReadonlyArray<QuizQuestion>;
    answers?: ReadonlyArray<QuizAnswer>;
    teams?: ReadonlyArray<QuizTeam>;
  };

  type Props = {
    seed?: GameTestSeed;
    sendAction?: (action: string, payload: unknown) => void;
    children: Snippet;
  };

  let { seed = {}, sendAction = () => {}, children }: Props = $props();

  // Test harness intentionally snapshots seed at mount — collections are not reactive after
  // creation, so capturing the initial value here is the desired behavior (silences
  // Svelte's state_referenced_locally warning).
  const initialSeed: GameTestSeed = seed;
  const initialSendAction = sendAction;

  const userId = initialSeed.userId ?? "test-user";

  const playersCollection = createTestCollection<Player>({
    id: "test-players",
    items: initialSeed.players ?? [],
    getKey: (player) => player.userId,
  });

  const gameStateCollection = createSingleResultTestCollection<Game>({
    id: "test-game-state",
    item: initialSeed.gameState ?? null,
    getKey: () => "current",
  });

  const rolesCollection = createTestCollection<Role>({
    id: "test-roles",
    items: initialSeed.roles ?? [],
    getKey: (role) => `${role.createdBy}-${role.createdTo}-${role.round}`,
  });

  const questionsCollection = createTestCollection<QuizQuestion>({
    id: "test-questions",
    items: initialSeed.questions ?? [],
    getKey: (question) => question.id,
  });

  const answersCollection = createTestCollection<QuizAnswer>({
    id: "test-answers",
    items: initialSeed.answers ?? [],
    getKey: (answer) => `${answer.questionId}:${answer.userId}`,
  });

  const teamsCollection = createTestCollection<QuizTeam>({
    id: "test-teams",
    items: initialSeed.teams ?? [],
    getKey: (team) => team.id,
  });

  setPlayersContext({ userId, collection: playersCollection } as unknown as PlayersContext);
  setGameStateContext({ collection: gameStateCollection } as unknown as GameStateContext);
  setRolesContext({ collection: rolesCollection } as unknown as RolesContext);
  setQuestionsContext({ collection: questionsCollection } as unknown as QuestionsContext);
  setAnswersContext({ collection: answersCollection } as unknown as AnswersContext);
  setTeamsContext({ collection: teamsCollection } as unknown as TeamsContext);
  setActionsContext({ sendAction: initialSendAction });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
</script>

<QueryClientProvider client={queryClient}>
  {@render children()}
</QueryClientProvider>
