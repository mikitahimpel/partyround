<script lang="ts">
  import { rankByScore } from "@partyround/game-sdk";
  import { getAtomRegistry } from "@partyround/atom-svelte";
  import { imageSrcAtom } from "@partyround/client-session";
  import {
    FinishedPhase,
    GamePhase,
    PresenceRail,
    preloadImages,
    WalkthroughEntry,
  } from "$lib/modules/game/core";
  import { upcomingPictures, type QuizAction, type QuizModel } from "@partyround/game-quiz";
  import type { Player, QuizQuestion, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import BoardPhase from "./board-phase/board-phase.svelte";
  import PastQuestionCard from "./past-questions/past-question-card.svelte";
  import PastQuestions from "./past-questions/past-questions.svelte";
  import PlanningPhase from "./planning-phase/planning-phase.svelte";
  import QuizPlayingPhase from "./quiz-playing-phase.svelte";
  import RevealPhase from "./reveal-phase/reveal-phase.svelte";
  import { nextStepOf } from "./reveal-phase/reveal-verdict";
  import RoundOverPhase from "./round-over-phase/round-over-phase.svelte";
  import StageLayout from "./stage-layout/stage-layout.svelte";
  import Scoreboard from "./scoreboard/scoreboard.svelte";
  import TeamScoreboard from "./team-scoreboard/team-scoreboard.svelte";

  type Props = {
    status: "planning" | "choosing" | "playing" | "revealed" | "round-ended" | "finished";
    model: QuizModel;
    players: ReadonlyArray<Player>;
    roomCode: string;
    isAdmin: boolean;
    currentUserId: string;
    teamMode: QuizTeamMode;
    onAction: (action: QuizAction) => void | Promise<void>;
    /** Opens the past questions sheet on arrival; /dev previews show it this way. */
    historyOpen?: boolean;
  };

  let {
    status,
    model,
    players,
    roomCode,
    isAdmin,
    currentUserId,
    teamMode,
    onAction,
    historyOpen = false,
  }: Props = $props();

  const registry = getAtomRegistry();

  // The next question's pictures load while this one is answered, so nothing pops in.
  $effect(() => {
    const sources = upcomingPictures(model).map((image) => registry.get(imageSrcAtom(image.imageId)));
    preloadImages(sources);
  });

  const answeredUserIds = $derived(new Set(model.answeredPlayerIds));
  const scoreEntries = $derived(
    model.scores.map((score) => ({
      userId: score.playerId,
      name: score.name,
      score: score.score,
      correctCount: score.correctCount,
      totalCount: score.totalCount,
    })),
  );
  const standings = $derived(
    rankByScore(
      model.scores.map((score) => ({
        id: score.playerId,
        name: score.name,
        score: score.score,
        isYou: score.playerId === currentUserId,
      })),
    ),
  );
  const showTeams = $derived(teamMode === "teams" && model.teamStandings.length > 0);
  // A board is played by teams whenever the room has them, so its rail ranks the teams.
  const boardHasTeams = $derived(model.teamStandings.length > 0);
  const boardCells = $derived(model.board?.columns.flatMap((column) => column.cells) ?? []);
  const questionNumber = $derived(
    model.board ? boardCells.filter((cell) => cell.played).length : model.questionIndex + 1,
  );
  const totalQuestions = $derived(model.board ? boardCells.length : model.questions.length);
  // The walkthrough goes through the game from its first question.
  const gameOrder = $derived([...model.history].reverse());
  const draftTeams = $derived(model.teams.length > 0 ? model.teams : buildBalancedTeams(players));

  const answeredRailItems = $derived(
    players.map((player) => ({
      id: player.userId,
      displayName: player.displayName,
      isCurrent: player.userId === currentUserId,
      isAdmin: player.isAdmin,
      state: answeredUserIds.has(player.userId),
    })),
  );

  function buildBalancedTeams(teamPlayers: ReadonlyArray<Player>) {
    const teamNames = [m.game_quiz_team_default_name_a(), m.game_quiz_team_default_name_b()];
    return teamNames.map((name, index) => ({
      id: `team-${index + 1}`,
      name,
      playerIds: teamPlayers
        .filter((_, position) => position % teamNames.length === index)
        .map((player) => player.userId),
    }));
  }

  function configureQuiz(generated: ReadonlyArray<QuizQuestion>) {
    if (teamMode === "teams" && model.teams.length === 0) {
      onAction({ _tag: "CreateTeams", teams: buildBalancedTeams(players) });
    }
    onAction({ _tag: "Configure", questions: generated });
  }
</script>

{#key status}
  {#if status === "planning"}
    <GamePhase {status}>
      <PlanningPhase
        {isAdmin}
        {roomCode}
        {teamMode}
        {players}
        {currentUserId}
        teams={draftTeams}
        onGenerated={configureQuiz}
      />
    </GamePhase>
  {:else if status === "choosing" && model.board}
    <GamePhase {status}>
      <StageLayout>
        <BoardPhase
          board={model.board}
          round={model.round}
          isHost={isAdmin}
          onPick={async (questionId) => onAction({ _tag: "PickCell", questionId })}
        />
        {#snippet rail()}
          {#if boardHasTeams}
            <TeamScoreboard teams={model.teamStandings} />
          {:else}
            <Scoreboard entries={scoreEntries} viewerId={currentUserId} />
          {/if}
        {/snippet}
      </StageLayout>
    </GamePhase>
  {:else if status === "playing"}
    <GamePhase {status}>
      <StageLayout>
        {#key model.currentQuestion?.id}
          <QuizPlayingPhase
            currentQuestion={model.currentQuestion}
            {questionNumber}
            {totalQuestions}
            answeredBy={model.answeredForMe}
            submittedAnswer={model.myAnswer}
            answeredCount={model.answeredPlayerIds.length}
            totalPlayers={players.length}
            onSubmitAnswer={(answer) => onAction({ _tag: "SubmitAnswer", ...answer })}
          />
        {/key}
        {#snippet rail()}
          <PresenceRail mode="answered" layout="rail" items={answeredRailItems} />
        {/snippet}
      </StageLayout>
    </GamePhase>
  {:else if status === "revealed" && model.reveal}
    <GamePhase {status}>
      <StageLayout>
        <RevealPhase
          reveal={model.reveal}
          {questionNumber}
          {totalQuestions}
          mySelection={model.myAnswer?.selectedOptionIds ?? []}
          {isAdmin}
          nextStep={nextStepOf(model)}
          heldUntil={model.heldUntil}
          onNext={() => onAction({ _tag: "NextQuestion" })}
          onSkip={() => onAction({ _tag: "NextQuestion", early: true })}
        />
        {#snippet rail()}
          {#if boardHasTeams}
            <TeamScoreboard teams={model.teamStandings} />
          {:else}
            <Scoreboard entries={scoreEntries} viewerId={currentUserId} />
          {/if}
        {/snippet}
      </StageLayout>
    </GamePhase>
  {:else if status === "round-ended"}
    <GamePhase {status}>
      <RoundOverPhase
        entries={scoreEntries}
        teams={model.teamStandings}
        {teamMode}
        viewerId={currentUserId}
        {isAdmin}
        round={model.round}
        heldUntil={model.heldUntil}
        onNextRound={() => onAction({ _tag: "NextRound" })}
        onSkip={() => onAction({ _tag: "NextRound", early: true })}
      />
    </GamePhase>
  {:else if status === "finished"}
    {#if showTeams || model.history.length > 0}
      <FinishedPhase {standings}>
        {#snippet body()}
          {#if showTeams}
            <TeamScoreboard teams={model.teamStandings} />
          {/if}
          {#if model.history.length > 0}
            <WalkthroughEntry count={model.history.length} initiallyOpen={historyOpen}>
              {#each gameOrder as entry (entry.key)}
                <PastQuestionCard {entry} />
              {/each}
            </WalkthroughEntry>
          {/if}
        {/snippet}
      </FinishedPhase>
    {:else}
      <FinishedPhase {standings} />
    {/if}
  {/if}
{/key}

<!-- Outside the phases, so the sheet stays open from one question to the next. A shown answer
     is the latest question itself, and the finished game goes through every question on its own
     screen, so neither needs the pill. -->
{#if status !== "finished" && status !== "revealed"}
  <PastQuestions
    history={model.history}
    roundResults={model.roundResults}
    initiallyOpen={historyOpen}
  />
{/if}
