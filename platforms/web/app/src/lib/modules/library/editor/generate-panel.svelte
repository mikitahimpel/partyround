<script lang="ts">
  import { Sparkles } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import type { GameModeId } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    gameId: GameModeId;
    busy: boolean;
    onGenerate: (topic: string, size: number | undefined) => void;
  };

  let { gameId, busy, onGenerate }: Props = $props();

  const DEFAULT_SIZES: Record<GameModeId, number | undefined> = {
    quiz: 12,
    "who-am-i": 20,
    signal: undefined,
  };

  let topic = $state("");
  let size = $state<number | undefined>(undefined);

  const shownSize = $derived(size ?? DEFAULT_SIZES[gameId]);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (topic.trim() === "" || busy) return;
    onGenerate(topic.trim(), shownSize);
  }
</script>

<form class="generate" onsubmit={submit}>
  <div class="generate__head">
    <Sparkles aria-hidden="true" />
    <span>{m.library_generate_title()}</span>
  </div>
  <p class="generate__hint">{m.library_generate_hint()}</p>
  <div class="generate__row">
    <div class="generate__field">
      <Label for="generate-topic">{m.library_generate_topic_label()}</Label>
      <Input id="generate-topic" bind:value={topic} placeholder={m.library_generate_topic_placeholder()} />
    </div>
    {#if gameId !== "signal"}
      <div class="generate__field generate__field--size">
        <Label for="generate-size">{m.library_generate_size_label()}</Label>
        <Input
          id="generate-size"
          type="number"
          min="3"
          max="30"
          value={shownSize}
          oninput={(event) => (size = Number.parseInt(event.currentTarget.value, 10) || undefined)}
        />
      </div>
    {/if}
    <Button type="submit" variant="secondary" disabled={busy || topic.trim() === ""}>
      {busy ? m.library_generate_busy() : m.library_generate_action()}
    </Button>
  </div>
</form>

<style>
  .generate {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-4);
    background: var(--color-surface-raised);
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--radius-xl);
  }

  .generate__head {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    font-weight: var(--font-weight-medium);
  }

  .generate__head :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  .generate__hint {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .generate__row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: flex-end;
  }

  .generate__field {
    display: grid;
    flex: 1 1 14rem;
    gap: var(--space-1);
  }

  .generate__field--size {
    flex: 0 0 6rem;
  }
</style>
