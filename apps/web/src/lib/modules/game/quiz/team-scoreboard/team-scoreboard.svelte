<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import ScoreboardCard from "../scoreboard-card/scoreboard-card.svelte";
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

<ScoreboardCard class="team-scoreboard__card">
  <Card.Header class="scoreboard-card__header">
    <div class="scoreboard-card__header-copy">
      <Card.Title>{title}</Card.Title>
      <p>{m.game_quiz_team_scoreboard_subtitle()}</p>
    </div>
  </Card.Header>
  <Card.Content class="team-scoreboard-list">
    <div class="team-scoreboard-list__items">
      {#each sorted as team, i}
        <div class="inline-game-card {i === 0 ? 'inline-game-card--leader' : ''}">
          <div class="team-scoreboard__row">
            <div class="team-scoreboard__row-lead">
              <span class="team-scoreboard__rank">{i + 1}</span>
              <span class="team-scoreboard__name">{team.teamName}</span>
            </div>
            <span class="team-scoreboard__score">{team.score}</span>
          </div>
          <ul class="team-scoreboard__members">
            {#each team.members as member}
              <li class="team-scoreboard__member">
                <span>{member.name}</span>
                <span>{member.score}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </Card.Content>
</ScoreboardCard>

<style>
  .inline-game-card {
    position: relative;
    overflow: hidden;
    padding: 0.82rem;
    background:
      radial-gradient(circle at 100% 0%, rgba(35, 183, 210, 0.08), transparent 9rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.62)),
      rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 18px 46px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.74);
    backdrop-filter: blur(18px);
  }
  :global(.team-scoreboard__card) {
    margin-left: auto;
    margin-right: auto;
    max-width: 28rem;
  }
  .team-scoreboard-list__items {
    display: grid;
    gap: 0.72rem;
  }
  .team-scoreboard__row {
    margin-bottom: var(--space-2);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .team-scoreboard__row-lead {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .team-scoreboard__rank {
    width: var(--space-6);
    font-size: var(--text-lg);
    line-height: var(--leading-lg);
    font-weight: var(--font-bold);
    color: #a3a3a3;
  }
  .team-scoreboard__name {
    font-weight: var(--font-semibold);
    color: #0a0a0a;
  }
  .team-scoreboard__score {
    font-weight: var(--font-bold);
    color: #0a0a0a;
  }
  .team-scoreboard__members {
    margin-left: var(--space-9);
  }
  .team-scoreboard__members > * + * {
    margin-top: var(--space-1);
  }
  .team-scoreboard__member {
    display: flex;
    justify-content: space-between;
    font-size: var(--text-sm);
    line-height: var(--leading-sm);
    color: #737373;
  }
</style>
