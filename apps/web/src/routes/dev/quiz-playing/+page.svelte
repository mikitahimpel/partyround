<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import { PublicKicker } from "$lib/components/layout";
  import { createCollection } from "@tanstack/svelte-db";
  import type {
    Player,
    QuizAnswer,
    QuizQuestion,
    QuizTeam,
  } from "@partyround/schema";
  import {
    setActionsContext,
    setAnswersContext,
    setPlayersContext,
    setTeamsContext,
  } from "$lib/modules/game/core";
  import { QuizGame } from "$lib/modules/game/quiz";

  const userId = "alice";
  const roomCode = "DEMO42";

  const players: ReadonlyArray<Player> = [
    { userId: "alice", displayName: "alice", isAdmin: true, status: "ready" },
    { userId: "bob", displayName: "bob", isAdmin: false, status: "ready" },
    { userId: "cara", displayName: "cara", isAdmin: false, status: "ready" },
    { userId: "dan", displayName: "dan", isAdmin: false, status: "ready" },
    { userId: "eli", displayName: "eli", isAdmin: false, status: "ready" },
  ];

  const questions: ReadonlyArray<QuizQuestion> = [
    {
      id: "q1",
      question: "Easy warmup",
      controlType: "single-select",
      options: [
        { id: "a", label: "Paris" },
        { id: "b", label: "London" },
        { id: "c", label: "Madrid" },
        { id: "d", label: "Rome" },
      ],
      correctAnswers: ["a"],
      difficulty: "easy",
      points: 10,
    },
    {
      id: "q2",
      question: "Which of these cosmic phenomena are produced by gravitational interactions between massive bodies in spacetime?",
      controlType: "single-select",
      options: [
        { id: "a", label: "Gravitational lensing of distant starlight" },
        { id: "b", label: "Magnetic field reversals in stellar cores" },
        { id: "c", label: "Tidal locking of planetary satellites" },
        { id: "d", label: "Quantum entanglement at galactic scales" },
      ],
      correctAnswers: ["a"],
      difficulty: "medium",
      points: 20,
    },
  ];

  const currentQuestion = questions[1];
  const questionIndex = 1;

  // Three of five players have already submitted — alice has not.
  const answers: ReadonlyArray<QuizAnswer> = [
    {
      questionId: currentQuestion.id,
      userId: "bob",
      selectedOptionIds: ["a"],
      answeredAt: Date.now() - 8200,
      isCorrect: true,
      points: 20,
    },
    {
      questionId: currentQuestion.id,
      userId: "cara",
      selectedOptionIds: ["c"],
      answeredAt: Date.now() - 5400,
      isCorrect: false,
      points: 0,
    },
    {
      questionId: currentQuestion.id,
      userId: "eli",
      selectedOptionIds: ["a"],
      answeredAt: Date.now() - 2100,
      isCorrect: true,
      points: 20,
    },
  ];

  const teams: ReadonlyArray<QuizTeam> = [];

  const playersCollection = createCollection<Player>({
    id: "dev-players",
    getKey: (p) => p.userId,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        begin();
        for (const p of players) write({ type: "insert", value: p });
        commit();
        markReady();
        return () => {};
      },
    },
  });

  const answersCollection = createCollection<QuizAnswer>({
    id: "dev-answers",
    getKey: (a) => `${a.questionId}:${a.userId}`,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        begin();
        for (const a of answers) write({ type: "insert", value: a });
        commit();
        markReady();
        return () => {};
      },
    },
  });

  const teamsCollection = createCollection<QuizTeam>({
    id: "dev-teams",
    getKey: (t) => t.id,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        begin();
        for (const t of teams) write({ type: "insert", value: t });
        commit();
        markReady();
        return () => {};
      },
    },
  });

  setPlayersContext({ collection: playersCollection as any, userId });
  setAnswersContext({ collection: answersCollection as any });
  setTeamsContext({ collection: teamsCollection as any });
  setActionsContext({ sendAction: () => {} });
</script>

<svelte:head>
  <title>Quiz playing preview</title>
</svelte:head>

<div class="dev-stage">
  <div class="room-page">
    <div class="room-status-band" aria-label="Room status">
      <a class="room-status-band__back" href="/app/dashboard" aria-label="Back to dashboard">
        <ArrowLeft />
      </a>
      <PublicKicker>Friday night</PublicKicker>
      <span class="room-status-band__cell">Mode <strong>Quiz</strong></span>
      <span class="room-status-band__sep">·</span>
      <span class="room-status-band__cell">Seats <strong>8 max</strong></span>
      <span class="room-status-band__round">R 01 // PLAYING</span>
      <span class="room-status-band__signal" aria-live="polite">
        <i></i>
        Live
      </span>
    </div>

    <main class="room-stage">
      <QuizGame
        status="playing"
        {roomCode}
        isAdmin={true}
        currentUserId={userId}
        teamMode="ffa"
        {questionIndex}
        {questions}
        {currentQuestion}
      />
    </main>
  </div>
</div>

<style>
  .dev-stage {
    position: relative;
    isolation: isolate;
    min-height: 100dvh;
    overflow-x: hidden;
    color: #101014;
    background:
      radial-gradient(circle at 16% 10%, rgba(35, 183, 210, 0.08), transparent 18rem),
      linear-gradient(145deg, #f7f8fa 0%, #eef2f4 55%, #f7f1e9 100%);
  }

  .dev-stage::before {
    position: absolute;
    inset: 0;
    z-index: -2;
    pointer-events: none;
    content: "";
    background-image:
      radial-gradient(circle at center, rgba(16, 16, 20, 0.08) 1px, transparent 1.5px),
      linear-gradient(rgba(16, 16, 20, 0.026) 1px, transparent 1px);
    background-size:
      28px 28px,
      100% 58px;
    mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.72), transparent 86%);
  }

  .room-page {
    width: min(100%, 28rem);
    margin-inline: auto;
    padding: clamp(0.85rem, 2.5vw, 1.75rem) clamp(0.75rem, 5vw, 3rem) 4rem;
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  @media (min-width: 1024px) {
    .room-page {
      width: min(100%, 78rem);
      padding-inline: clamp(1.5rem, 5vw, 3rem);
      gap: 1.4rem;
    }
  }

  @media (min-width: 1536px) {
    .room-page {
      width: min(100%, 82rem);
    }
  }

  .room-status-band {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.9rem;
    padding: 0.6rem 0.7rem 0.6rem 0.6rem;
    background: rgba(255, 255, 255, 0.78);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    color: #525258;
    font-size: 0.82rem;
    backdrop-filter: blur(20px);
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
    position: relative;
    z-index: 2;
  }

  @media (min-width: 1024px) {
    .room-status-band {
      gap: 1.1rem;
      padding: 0.7rem 0.95rem 0.7rem 0.7rem;
      font-size: 0.9rem;
      min-height: 3rem;
    }
  }

  @media (min-width: 1280px) {
    .room-status-band {
      min-height: 3.25rem;
    }
  }

  .room-status-band__back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    color: rgba(16, 16, 20, 0.62);
    background: transparent;
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .room-status-band__back :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  .room-status-band__cell {
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
  }

  .room-status-band__cell strong {
    color: #101014;
    font-weight: 720;
    font-variant-numeric: tabular-nums;
  }

  .room-status-band__sep {
    color: #cdcdd3;
  }

  .room-status-band__round {
    margin-left: auto;
    color: rgba(16, 16, 20, 0.62);
    font-size: 0.78rem;
    font-weight: 740;
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
    text-transform: uppercase;
  }

  .room-status-band__signal {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    padding: 0.32rem 0.78rem;
    color: #047857;
    font-size: 0.78rem;
    font-weight: 720;
    letter-spacing: 0.04em;
    background: rgba(16, 185, 129, 0.13);
    border-radius: 999px;
  }

  .room-status-band__signal i {
    width: 0.42rem;
    height: 0.42rem;
    background: #16a34a;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.18);
  }

  .room-stage {
    position: relative;
    padding-block: clamp(0.5rem, 2vw, 1rem);
    min-width: 0;
  }

  @media (max-width: 640px) {
    .room-page {
      padding-inline: 0.75rem;
      padding-bottom: 5.5rem;
    }

    .room-status-band__round {
      margin-left: 0;
    }
  }
</style>
