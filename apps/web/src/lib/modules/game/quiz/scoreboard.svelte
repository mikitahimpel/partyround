<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import { Podium } from "$lib/modules/game/core";

  interface ScoreEntry {
    name: string;
    score: number;
    correctCount: number;
    totalCount: number;
  }

  type Props = {
    entries: ReadonlyArray<ScoreEntry>;
    title?: string;
  };
  let { entries, title = "Scoreboard" }: Props = $props();

  const sorted = $derived([...entries].sort((a, b) => b.score - a.score));
</script>

<Podium entries={entries} />

<Card.Root class="scoreboard-card mx-auto max-w-md">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
  </Card.Header>
  <Card.Content>
    <div class="space-y-2">
      {#each sorted as entry, i}
        <div
          class="flex items-center justify-between rounded-lg p-2 {i === 0 ? 'bg-yellow-500/10' : ''}"
          data-testid="scoreboard-entry"
        >
          <div class="flex items-center gap-3">
            <span class="w-6 text-lg font-bold text-neutral-400">{i + 1}</span>
            <AvatarCircle name={entry.name} size="sm" />
            <span class="font-medium text-neutral-950">{entry.name}</span>
          </div>
          <div class="text-right">
            <span class="font-bold text-neutral-950">{entry.score}</span>
            <span class="ml-2 text-sm text-neutral-500">{entry.correctCount}/{entry.totalCount}</span>
          </div>
        </div>
      {/each}
    </div>
  </Card.Content>
</Card.Root>
