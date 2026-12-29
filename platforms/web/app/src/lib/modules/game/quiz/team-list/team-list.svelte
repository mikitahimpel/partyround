<script lang="ts">
  import * as Card from "@partyround/ui/card";
  import { PlayerAvatar } from "@partyround/ui/avatar";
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

<Card.Root class="team-list">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
  </Card.Header>
  <Card.Content>
    <div class="team-list__teams">
      {#each teams as team (team.id)}
        <section class="team-list__team">
          <h3 class="team-list__name">{team.name}</h3>
          <ul class="team-list__players">
            {#each team.playerNames as name, position (position)}
              <li class="team-list__player">
                <PlayerAvatar {name} size="sm" />
                <span>{name}</span>
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </div>
  </Card.Content>
</Card.Root>

<style>
  :global(.team-list.card) {
    box-shadow: var(--shadow-xs);
  }

  .team-list__teams {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: var(--space-3);
  }

  .team-list__team {
    display: grid;
    align-content: start;
    gap: var(--space-2);
    padding: var(--space-3);
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
  }

  .team-list__name {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  .team-list__players {
    display: grid;
    gap: var(--space-1_5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .team-list__player {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
  }
</style>
