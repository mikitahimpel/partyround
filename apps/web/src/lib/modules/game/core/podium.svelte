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
  const medals: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };
</script>

{#if top3.length >= 2}
  <div class="flex items-end justify-center gap-2 mb-6">
    {#each podiumOrder as { entry, rank }}
      <div class="flex flex-col items-center gap-2 w-28">
        <AvatarCircle name={entry.name} size="lg" />
        <span class="text-sm font-medium text-white truncate max-w-full">{entry.name}</span>
        <span class="text-xs text-white/60">{entry.score} pts</span>
        <div class="w-full rounded-t-lg bg-gradient-to-b {colors[rank]} {heights[rank]} flex items-center justify-center">
          <span class="text-2xl">{medals[rank]}</span>
        </div>
      </div>
    {/each}
  </div>
{/if}
