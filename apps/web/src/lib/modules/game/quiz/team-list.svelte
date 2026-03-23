<script lang="ts">
  import * as Card from "$lib/ui/components/card";

  interface Team {
    id: string;
    name: string;
    playerNames: string[];
  }

  interface Props {
    teams: ReadonlyArray<Team>;
    title?: string;
  }

  let { teams, title = "Teams" }: Props = $props();
</script>

<Card.Root class="max-w-md mx-auto">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
  </Card.Header>
  <Card.Content>
    <div class="space-y-4">
      {#each teams as team}
        <div class="rounded border border-white/10 p-3">
          <h3 class="font-semibold text-white mb-2">{team.name}</h3>
          <ul class="space-y-1">
            {#each team.playerNames as name}
              <li class="text-sm text-white/70">{name}</li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </Card.Content>
</Card.Root>
