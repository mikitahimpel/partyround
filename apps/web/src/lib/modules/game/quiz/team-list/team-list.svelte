<script lang="ts">
  import * as Card from "$lib/ui/components/card";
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

<Card.Root class="game-form-card">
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
</Card.Root>

<style>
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
