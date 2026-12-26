<script lang="ts">
  import { Button } from "@partyround/ui/button";
  import type { QuizTeamMode } from "@partyround/schema";
  import type { TeamStanding } from "@partyround/game-quiz";
  import * as m from "$lib/paraglide/messages";
  import Scoreboard, { type ScoreEntry } from "../scoreboard/scoreboard.svelte";
  import TeamScoreboard from "../team-scoreboard/team-scoreboard.svelte";

  type Props = {
    entries: ReadonlyArray<ScoreEntry>;
    teams: ReadonlyArray<TeamStanding>;
    teamMode: QuizTeamMode;
    viewerId: string;
    isAdmin: boolean;
    onNextRound: () => void;
  };
  let { entries, teams, teamMode, viewerId, isAdmin, onNextRound }: Props = $props();

  const showTeams = $derived(teamMode === "teams" && teams.length > 0);
</script>

<div class="round-over">
  <header class="round-over__summary">
    <span class="round-over__eyebrow">{m.game_quiz_ended_kicker()}</span>
    <h2 class="round-over__title">{m.game_quiz_ended_title()}</h2>
    <p class="round-over__copy">{m.game_quiz_ended_copy()}</p>
  </header>

  <div class="round-over__board">
    {#if showTeams}
      <TeamScoreboard {teams} />
    {:else}
      <Scoreboard {entries} {viewerId} title={m.game_quiz_ended_breakdown_title()} />
    {/if}
  </div>

  <div class="round-over__action">
    {#if isAdmin}
      <Button size="lg" class="round-over__next" onclick={onNextRound}>
        {m.game_next_round_button()}
      </Button>
    {:else}
      <p class="round-over__waiting">{m.game_quiz_ended_waiting_host()}</p>
    {/if}
  </div>
</div>

<style>
  .round-over {
    display: grid;
    grid-template-areas:
      "summary"
      "board"
      "action";
    gap: var(--space-4);
    min-width: 0;
    animation: round-over-in var(--duration-enter) var(--ease-out) both;
  }

  .round-over__summary {
    grid-area: summary;
    display: grid;
    gap: var(--space-1_5);
    padding-block: var(--space-2);
  }

  .round-over__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-micro--line-height);
    letter-spacing: 0.04em;
    text-transform: uppercase;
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
    max-width: 40ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .round-over__board {
    grid-area: board;
    min-width: 0;
  }

  .round-over__action {
    grid-area: action;
  }

  .round-over__action :global(.round-over__next) {
    width: 100%;
  }

  .round-over__waiting {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  @media (min-width: 1024px) {
    .round-over {
      grid-template-columns: minmax(0, 1fr) 18rem;
      grid-template-rows: auto 1fr;
      grid-template-areas:
        "board summary"
        "board action";
      align-items: start;
      column-gap: var(--space-6);
    }

    .round-over__summary {
      padding-block: 0;
    }
  }

  @keyframes round-over-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
</style>
