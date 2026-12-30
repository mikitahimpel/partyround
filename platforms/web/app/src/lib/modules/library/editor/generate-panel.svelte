<script lang="ts">
  import { Sparkles } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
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
    board: undefined,
  };

  let topic = $state("");
  let size = $state<number | undefined>(undefined);
  // The button stays enabled; pressing it without a topic says what is missing.
  let missingTopic = $state(false);

  const shownSize = $derived(size ?? DEFAULT_SIZES[gameId]);

  function setSize(value: string) {
    size = Number.parseInt(value, 10) || undefined;
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    const trimmed = topic.trim();
    missingTopic = trimmed === "";
    if (missingTopic) return;
    onGenerate(trimmed, shownSize);
  }
</script>

<form onsubmit={submit} novalidate>
  <Section
    variant="dashed"
    level={3}
    title={m.library_generate_title()}
    description={m.library_generate_hint()}
  >
    {#snippet media()}<Sparkles aria-hidden="true" class="generate__icon" />{/snippet}
    <div class="generate__row">
      <Field
        id="generate-topic"
        label={m.library_generate_topic_label()}
        error={missingTopic ? m.library_generate_topic_required() : undefined}
        class="generate__topic"
      >
        {#snippet children(attributes)}
          <Input
            {...attributes}
            bind:value={topic}
            oninput={() => (missingTopic = false)}
            placeholder={m.library_generate_topic_placeholder()}
          />
        {/snippet}
      </Field>
      {#if DEFAULT_SIZES[gameId] !== undefined}
        <Field id="generate-size" label={m.library_generate_size_label()} class="generate__size">
          {#snippet children(attributes)}
            <Input
              {...attributes}
              type="number"
              min="3"
              max="30"
              value={shownSize}
              oninput={(event) => setSize(event.currentTarget.value)}
            />
          {/snippet}
        </Field>
      {/if}
      <Button type="submit" variant="secondary" disabled={busy} class="generate__submit">
        {busy ? m.library_generate_busy() : m.library_generate_action()}
      </Button>
    </div>
  </Section>
</form>

<style>
  :global(.generate__icon) {
    width: var(--space-5);
    height: var(--space-5);
    color: var(--color-accent-text);
  }

  /* The button sits on the inputs' line; an error under the topic grows the row downwards. */
  .generate__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: var(--space-3);
    align-items: start;
  }

  .generate__row:not(:has(:global(.generate__size))) {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .generate__row :global(.generate__size) {
    width: 6rem;
  }

  /* Label height plus the field gap puts the button level with the inputs. */
  .generate__row :global(.generate__submit) {
    margin-top: calc(var(--text-callout--line-height) + var(--field-gap));
  }

  @media (max-width: 479px) {
    .generate__row,
    .generate__row:not(:has(:global(.generate__size))) {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .generate__row :global(.generate__topic) {
      grid-column: 1 / -1;
    }

    .generate__row:not(:has(:global(.generate__size))) :global(.generate__submit) {
      grid-column: 1 / -1;
      margin-top: 0;
    }
  }
</style>
