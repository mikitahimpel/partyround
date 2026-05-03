<script lang="ts">
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";

  interface PodiumEntry {
    name: string;
    score: number;
  }

  type Props = {
    entries: ReadonlyArray<PodiumEntry>;
  };
  let { entries }: Props = $props();

  const top3 = $derived([...entries].sort((a, b) => b.score - a.score).slice(0, 3));

  const podiumOrder = $derived(
    top3.length === 3
      ? [{ entry: top3[1], rank: 2 }, { entry: top3[0], rank: 1 }, { entry: top3[2], rank: 3 }]
      : top3.map((entry, i) => ({ entry, rank: i + 1 }))
  );

  const heights: Record<number, string> = { 1: "h-28", 2: "h-20", 3: "h-14" };
  const colors: Record<number, string> = {
    1: "from-yellow-400 to-yellow-600",
    2: "from-gray-300 to-gray-500",
    3: "from-amber-600 to-amber-800",
  };
</script>

{#if top3.length >= 2}
  <div class="podium">
    {#each podiumOrder as { entry, rank }}
      <div class="flex w-28 flex-col items-center gap-2">
        <AvatarCircle name={entry.name} size="lg" />
        <span class="max-w-full truncate text-sm font-medium text-neutral-950">{entry.name}</span>
        <span class="text-xs font-semibold text-neutral-500">{entry.score} pts</span>
        <div class="flex w-full items-center justify-center rounded-t-lg bg-gradient-to-b {colors[rank]} {heights[rank]}">
          <span class="font-clash text-2xl font-semibold text-white">{rank}</span>
        </div>
      </div>
    {/each}
  </div>
{/if}
