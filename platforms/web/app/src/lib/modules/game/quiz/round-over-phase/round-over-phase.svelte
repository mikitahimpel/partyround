<script lang="ts">
  import { RESULTS_HOLD_MS } from "@partyround/game-sdk";
  import type { QuizTeamMode } from "@partyround/schema";
  import type { TeamStanding } from "@partyround/game-quiz";
  import * as m from "$lib/paraglide/messages";
  import { HoldButton, ResultsBar } from "$lib/modules/game/core";
  import Scoreboard, { type ScoreEntry } from "../scoreboard/scoreboard.svelte";
  import TeamScoreboard from "../team-scoreboard/team-scoreboard.svelte";

  type Props = {
    entries: ReadonlyArray<ScoreEntry>;
    teams: ReadonlyArray<TeamStanding>;
    teamMode: QuizTeamMode;
    viewerId: string;
    isAdmin: boolean;
    /** The round just played, counted from one. */
    round: number;
    /** Until when the results stay up before a plain Next round goes. */
    heldUntil?: number;
    onNextRound: () => void;
    /** Next round marked early, for a host who holds the button down. */
    onSkip?: () => void;
  };
  let {
    entries,
    teams,
    teamMode,
    viewerId,
    isAdmin,
    round,
    heldUntil,
    onNextRound,
    onSkip = onNextRound,
  }: Props = $props();

  const showTeams = $derived(teamMode === "teams" && teams.length > 0);
</script>

<!-- Between rounds: what happened, the standings, and the host's one step in the bar along the
     bottom, as on every other screen of the game. A guest sees who they're waiting for instead. -->
<div class="round-over">
  <header class="round-over__summary">
    <span class="round-over__eyebrow">{m.game_quiz_ended_kicker()}</span>
    <h2 class="round-over__title">{m.game_quiz_ended_title()}</h2>
    <p class="round-over__copy">{m.game_quiz_ended_copy()}</p>
  </header>

  <div class="round-over__column">
  <div class="round-over__board">
    {#if showTeams}
      <TeamScoreboard {teams} />
    {:else}
      <Scoreboard {entries} {viewerId} title={m.game_quiz_ended_breakdown_title()} />
    {/if}
  </div>

  {#if isAdmin}
    <ResultsBar status={m.game_quiz_round_done({ round })} label={m.game_next_round_button()}>
      <HoldButton until={heldUntil} holdMs={RESULTS_HOLD_MS} onPress={onNextRound} {onSkip}>
        {m.game_next_round_button()}
      </HoldButton>
    </ResultsBar>
  {:else}
    <p class="round-over__waiting">{m.game_quiz_ended_waiting_host()}</p>
  {/if}
  </div>
</div>

<style>
  .round-over {
    display: grid;
    gap: var(--page-gap);
    min-width: 0;
    /* Backwards only: a transform left after the entrance would hold the phone's fixed action
       bar inside this block. */
    animation: round-over-in var(--duration-enter) var(--ease-out) backwards;
  }

  .round-over__summary {
    display: grid;
    gap: var(--space-1_5);
  }

  .round-over__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-caption--line-height);
  }

  .round-over__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .round-over__copy {
    max-width: 48ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  /* The standings span the room's column like every phase of the game, the host's bar right
     under them. */
  .round-over__column {
    display: grid;
    gap: var(--page-gap);
    min-width: 0;
  }

  .round-over__board {
    min-width: 0;
  }

  .round-over__waiting {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    text-align: center;
  }

  @keyframes round-over-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .round-over {
      animation-duration: 1ms;
    }
  }
</style>
