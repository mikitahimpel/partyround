<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "$lib/ui/components/button";
  import Confetti from "$lib/ui/components/confetti.svelte";
  import GamePhase from "./scaffold/game-phase.svelte";
  import GamePhaseHeader from "./scaffold/game-phase-header.svelte";
  import { PublicKicker } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    kicker?: string;
    title?: string;
    subtitle?: string;
    body?: Snippet;
  };

  let {
    kicker = m.game_finished_kicker(),
    title = m.game_finished_title(),
    subtitle = m.game_finished_subtitle(),
    body,
  }: Props = $props();
</script>

<Confetti />
<GamePhase status="finished" animate={false}>
  <GamePhaseHeader>
    <div aria-live="assertive">
      <PublicKicker>{kicker}</PublicKicker>
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  </GamePhaseHeader>
  {#if body}
    {@render body()}
  {/if}
  <Button href="/app/dashboard" class="finished-phase__cta" size="lg">{m.game_finished_back_to_dashboard()}</Button>
</GamePhase>

<style>
  :global(.finished-phase__cta) {
    width: 100%;
  }
</style>
