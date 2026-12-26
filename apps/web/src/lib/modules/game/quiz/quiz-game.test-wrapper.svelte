<script lang="ts">
  import type { GameActionMessage } from "$lib/modules/game/core";
  import { createCollection } from "@tanstack/svelte-db";
  import type {
    Player,
    PublicQuizAnswer,
    PublicQuizQuestion,
    QuizTeam,
    QuizTeamMode,
  } from "@partyround/schema";
  import {
    setActionsContext,
    setAnswersContext,
    setPlayersContext,
    setTeamsContext,
  } from "$lib/modules/game/core";
  import QuizGame from "./quiz-game.svelte";

  export let status = "round-ended";
  export let roomCode = "TEST42";
  export let isAdmin = false;
  export let currentUserId = "alice";
  export let teamMode: QuizTeamMode = "ffa";
  export let questionIndex = 0;
  export let questions: ReadonlyArray<PublicQuizQuestion> = [];
  export let currentQuestion: PublicQuizQuestion | undefined = undefined;
  export let players: ReadonlyArray<Player> = [];
  export let answers: ReadonlyArray<PublicQuizAnswer> = [];
  export let teams: ReadonlyArray<QuizTeam> = [];
  export let sendGame: (action: GameActionMessage) => void = () => {};

  function seededCollection<T extends object>(
    id: string,
    items: ReadonlyArray<T>,
    getKey: (item: T) => string,
  ) {
    return createCollection<T>({
      id,
      getKey,
      sync: {
        sync: ({ begin, write, commit, markReady }) => {
          begin();
          for (const item of items) {
            write({ type: "insert", value: item });
          }
          commit();
          markReady();
          return () => {};
        },
      },
    });
  }

  const collectionId = `quiz-game-test-${Math.random().toString(36).slice(2)}`;
  const playersCollection = seededCollection(
    `${collectionId}-players`,
    players,
    (player) => player.userId,
  );
  const answersCollection = seededCollection(
    `${collectionId}-answers`,
    answers,
    (answer) => `${answer.questionId}:${answer.userId}`,
  );
  const teamsCollection = seededCollection(
    `${collectionId}-teams`,
    teams,
    (team) => team.id,
  );

  setPlayersContext({ collection: playersCollection as any, userId: currentUserId });
  setAnswersContext({ collection: answersCollection as any });
  setTeamsContext({ collection: teamsCollection as any });
  setActionsContext({ sendRoom: () => {}, sendGame });
</script>

<QuizGame
  {status}
  {roomCode}
  {isAdmin}
  {currentUserId}
  {teamMode}
  {questionIndex}
  {questions}
  currentQuestion={currentQuestion ?? questions[questionIndex]}
/>
