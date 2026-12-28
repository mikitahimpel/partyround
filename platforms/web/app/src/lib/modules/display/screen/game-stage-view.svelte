<script lang="ts">
  import type { Seats } from "@partyround/display-model";
  import type { GameStage } from "@partyround/client-display";
  import QuizStage from "./quiz/quiz-stage.svelte";
  import SignalStage from "./signal/signal-stage.svelte";
  import WhoAmIStage from "./who-am-i/who-am-i-stage.svelte";

  type Props = { stage: GameStage; seats: Seats; now: number; timerEndsAt: number | null };
  let { stage, seats, now, timerEndsAt }: Props = $props();
</script>

<!-- Each game draws its own stage; a new game adds one case here. -->
{#if stage._tag === "WhoAmI"}
  <WhoAmIStage view={stage.view} {seats} />
{:else if stage._tag === "Quiz"}
  <QuizStage view={stage.view} {seats} {now} {timerEndsAt} />
{:else}
  <SignalStage view={stage.view} {seats} {now} />
{/if}
