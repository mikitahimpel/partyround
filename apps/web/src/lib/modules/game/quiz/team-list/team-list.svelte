<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import { GameFormCard } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

  interface Team {
    id: string;
    name: string;
    playerNames: string[];
  }

  type Props = {
    teams: ReadonlyArray<Team>;
    title?: string;
  };
  let { teams, title = m.game_quiz_team_list_title() }: Props = $props();
</script>

<GameFormCard>
  <Card.Header>
    <Card.Title>{title}</Card.Title>
  </Card.Header>
  <Card.Content>
    <div class="team-list">
      {#each teams as team}
        <div class="inline-game-card team-list__team">
          <h3 class="team-list__name">{team.name}</h3>
          <ul class="team-list__players">
            {#each team.playerNames as name}
              <li class="team-list__player">{name}</li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </Card.Content>
</GameFormCard>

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
  .team-list > * + * {
    margin-top: var(--space-4);
  }
  .team-list__name {
    margin-bottom: var(--space-2);
    font-weight: var(--font-semibold);
    color: #0a0a0a;
  }
  .team-list__players > * + * {
    margin-top: var(--space-1);
  }
  .team-list__player {
    font-size: var(--text-sm);
    line-height: var(--leading-sm);
    color: #737373;
  }
</style>
