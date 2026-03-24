<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Scoreboard } from "$lib/modules/game/quiz";
  import Confetti from "$lib/ui/components/confetti.svelte";
  import type { Player } from "@party-games/schema";

  type Props = {
    players: ReadonlyArray<Player>;
  };

  let { players }: Props = $props();
</script>

<Confetti />
<div aria-live="assertive">
  <h2 class="text-2xl font-bold text-white">Game Over</h2>
</div>
<Scoreboard entries={players.map((p) => ({
  name: p.userId, score: 0, correctCount: 0, totalCount: 0,
}))} />
<Button href="/app/dashboard" class="w-full" size="lg">Back to Dashboard</Button>
