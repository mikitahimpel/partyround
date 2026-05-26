<script lang="ts">
  import { GameTestHarness, type GameTestSeed } from "$lib/testing";
  import type { QuizQuestion, QuizTeamMode } from "@partyround/schema";
  import QuizGame from "./quiz-game.svelte";

  type Props = {
    status: string;
    roomCode?: string;
    isAdmin?: boolean;
    currentUserId?: string;
    teamMode?: QuizTeamMode;
    questionIndex?: number;
    questions?: ReadonlyArray<QuizQuestion>;
    currentQuestion?: QuizQuestion;
    seed?: GameTestSeed;
    sendAction?: (action: string, payload: unknown) => void;
  };

  let {
    status,
    roomCode = "TEST42",
    isAdmin = false,
    currentUserId = "u1",
    teamMode = "ffa",
    questionIndex = 0,
    questions = [],
    currentQuestion,
    seed = {},
    sendAction = () => {},
  }: Props = $props();
</script>

<GameTestHarness {seed} {sendAction}>
  <QuizGame
    {status}
    {roomCode}
    {isAdmin}
    {currentUserId}
    {teamMode}
    {questionIndex}
    {questions}
    {currentQuestion}
  />
</GameTestHarness>
