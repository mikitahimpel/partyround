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

<Card.Root class="max-w-md mx-auto">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
  </Card.Header>
  <Card.Content>
    <div class="space-y-2">
      {#each sorted as entry, i}
        <div class="flex justify-between items-center p-2 rounded {i === 0 ? 'bg-yellow-500/10' : ''}">
          <div class="flex items-center gap-3">
            <span class="text-lg font-bold text-white/40 w-6">{i + 1}</span>
            <AvatarCircle name={entry.name} size="sm" />
            <span class="font-medium text-white">{entry.name}</span>
          </div>
          <div class="text-right">
            <span class="font-bold text-white">{entry.score}</span>
            <span class="text-sm text-white/40 ml-2">{entry.correctCount}/{entry.totalCount}</span>
          </div>
        </div>
      {/each}
    </div>
  </Card.Content>
</Card.Root>
