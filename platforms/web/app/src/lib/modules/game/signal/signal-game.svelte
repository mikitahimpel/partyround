<script lang="ts">
  import type { SignalAction, SignalModel } from "@partyround/game-signal";
  import FinishedPhase from "./phases/finished-phase.svelte";
  import RevealingPhase from "./phases/revealing-phase.svelte";
  import RoundOverPhase from "./phases/round-over-phase.svelte";
  import SendingPhase from "./phases/sending-phase.svelte";
  import SignalSetup from "./setup/signal-setup.svelte";

  type Props = {
    model: SignalModel;
    roomCode: string;
    isHost: boolean;
    playerCount: number;
    isSending: boolean;
    onAction: (action: SignalAction) => void;
  };

  let { model, roomCode, isHost, playerCount, isSending, onAction }: Props = $props();

  // A new round or a new stage starts its drafts (picked clues, chosen word) from scratch.
  const stageKey = $derived(
    model._tag === "Sending" || model._tag === "Revealing" || model._tag === "RoundOver"
      ? `${model._tag}:${model.round.number}`
      : model._tag,
  );
</script>

{#key stageKey}
  {#if model._tag === "Setup"}
    <SignalSetup {model} {roomCode} {isHost} {playerCount} {isSending} {onAction} />
  {:else if model._tag === "Sending"}
    <SendingPhase {model} {isSending} {onAction} />
  {:else if model._tag === "Revealing"}
    <RevealingPhase {model} {isSending} {onAction} />
  {:else if model._tag === "RoundOver"}
    <RoundOverPhase {model} {isHost} {isSending} {onAction} />
  {:else}
    <FinishedPhase {model} {isHost} {isSending} {onAction} />
  {/if}
{/key}
