<script lang="ts">
  import * as Card from "$lib/ui/components/card";

  interface Team {
    id: string;
    name: string;
    playerNames: string[];
  }

  type Props = {
    teams: ReadonlyArray<Team>;
    title?: string;
  };
  let { teams, title = "Teams" }: Props = $props();
</script>

<Card.Root class="game-form-card">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
  </Card.Header>
  <Card.Content>
    <div class="space-y-4">
      {#each teams as team}
        <div class="rounded-lg border border-neutral-950/10 bg-white/45 p-3">
          <h3 class="mb-2 font-semibold text-neutral-950">{team.name}</h3>
          <ul class="space-y-1">
            {#each team.playerNames as name}
              <li class="text-sm text-neutral-500">{name}</li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </Card.Content>
</Card.Root>
