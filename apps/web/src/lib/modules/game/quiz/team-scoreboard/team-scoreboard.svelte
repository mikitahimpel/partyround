<script lang="ts">
  import * as Card from "@partyround/ui/card";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";

  interface TeamScore {
    teamId: string;
    teamName: string;
    score: number;
    members: ReadonlyArray<{ name: string; score: number }>;
  }

  type Props = {
    teams: ReadonlyArray<TeamScore>;
    title?: string;
  };
  let { teams, title = m.game_quiz_team_scoreboard_title() }: Props = $props();

  const sorted = $derived([...teams].sort((a, b) => b.score - a.score));
</script>

<Card.Root class="team-scoreboard">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
    <Card.Description>{m.game_quiz_team_scoreboard_subtitle()}</Card.Description>
  </Card.Header>
  <ol class="team-scoreboard__teams" aria-label={title}>
    {#each sorted as team, index (team.teamId)}
      <li class={["team-scoreboard__team", { "is-leader": index === 0 }]}>
        <div class="team-scoreboard__head">
          <span class="team-scoreboard__rank">{index + 1}</span>
          <span class="team-scoreboard__name">{team.teamName}</span>
          <span class="team-scoreboard__score">{team.score}</span>
        </div>
        <ul class="team-scoreboard__members">
          {#each team.members as member, position (position)}
            <li class="team-scoreboard__member">
              <PlayerAvatar name={member.name} size="sm" />
              <span class="team-scoreboard__member-name">{member.name}</span>
              <span class="team-scoreboard__member-score">{member.score}</span>
            </li>
          {/each}
        </ul>
      </li>
    {/each}
  </ol>
</Card.Root>

<style>
  /* The kit's CardDescription is a <p> and the app has no paragraph margin reset. */
  :global(.team-scoreboard [data-slot="card-description"]) {
    margin: 0;
  }

  :global(.team-scoreboard.card) {
    gap: var(--space-3);
    padding-bottom: var(--space-2);
    box-shadow: var(--shadow-xs);
  }

  .team-scoreboard__teams {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .team-scoreboard__team {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-5);
    border-top: 1px solid var(--color-border);
  }

  .team-scoreboard__head {
    display: grid;
    grid-template-columns: var(--space-6) minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--space-2);
  }

  .team-scoreboard__rank {
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .is-leader .team-scoreboard__rank {
    color: var(--color-accent-text);
  }

  .team-scoreboard__name {
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .team-scoreboard__score {
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    font-variant-numeric: tabular-nums;
  }

  .team-scoreboard__members {
    display: grid;
    margin: 0;
    padding: 0 0 0 var(--space-8);
    list-style: none;
  }

  .team-scoreboard__member {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2_5);
    min-height: var(--space-9);
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    font-variant-numeric: tabular-nums;
  }

  .team-scoreboard__member-name {
    overflow: hidden;
    color: var(--color-foreground);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (max-width: 639px) {
    .team-scoreboard__team {
      padding-inline: var(--space-4);
    }

    .team-scoreboard__members {
      padding-left: var(--space-6);
    }
  }
</style>
