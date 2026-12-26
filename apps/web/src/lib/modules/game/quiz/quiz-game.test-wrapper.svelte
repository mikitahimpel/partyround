<script lang="ts">
  import { projectQuizClient, type QuizAction, type QuizView } from "@partyround/game-quiz";
  import type { Seat } from "@partyround/game-core";
  import type {
    Player,
    PublicQuizAnswer,
    PublicQuizQuestion,
    QuizTeam,
    QuizTeamMode,
  } from "@partyround/schema";
  import QuizGame from "./quiz-game.svelte";

  type Props = {
    status: "planning" | "playing" | "round-ended" | "finished";
    currentUserId?: string;
    isAdmin?: boolean;
    teamMode?: QuizTeamMode;
    questionIndex?: number;
    questions?: ReadonlyArray<PublicQuizQuestion>;
    currentQuestion?: PublicQuizQuestion;
    players?: ReadonlyArray<Player>;
    answers?: ReadonlyArray<PublicQuizAnswer>;
    teams?: ReadonlyArray<QuizTeam>;
    onAction?: (action: QuizAction) => void;
  };

  let {
    status,
    currentUserId = "alice",
    isAdmin = false,
    teamMode = "ffa",
    questionIndex = 0,
    questions = [],
    players = [],
    answers = [],
    teams = [],
    onAction = () => {},
  }: Props = $props();

  const toSeat = (player: Player): Seat => ({
    playerId: player.userId,
    name: player.displayName,
    role: player.isAdmin ? "host" : "guest",
    presence: "online",
    readiness: player.status === "ready" ? "ready" : "waiting",
  });

  const view = $derived<QuizView>(
    status === "playing"
      ? { _tag: "Answering", round: 0, teams, questions, answers, index: questionIndex }
      : { _tag: "RoundOver", round: 0, teams, questions, answers },
  );
  const model = $derived(
    projectQuizClient(view, { viewer: currentUserId, seats: players.map(toSeat) }),
  );
</script>

<QuizGame
  {status}
  {model}
  {players}
  roomCode="TEST42"
  {isAdmin}
  {currentUserId}
  {teamMode}
  {onAction}
/>
