<script lang="ts">
  import { Check, Plus } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    /** Themes offered as chips. */
    suggestions: ReadonlyArray<string>;
    /** The themes chosen, in the order they were picked. */
    selected: ReadonlyArray<string>;
    /** How many themes the pack takes at most. */
    max: number;
    /** When set, the pack takes exactly this many themes and AI fills the ones left open. */
    exact?: number;
    onChange: (next: ReadonlyArray<string>) => void;
  };

  let { suggestions, selected, max, exact, onChange }: Props = $props();

  // A theme a host typed becomes a chip too, after the suggestions.
  const chips = $derived([...suggestions, ...selected.filter((t) => !suggestions.includes(t))]);
  const full = $derived(selected.length >= max);
  const fromAi = $derived(exact === undefined ? 0 : Math.max(0, exact - selected.length));

  let draft = $state("");

  function toggle(theme: string) {
    if (selected.includes(theme)) {
      onChange(selected.filter((t) => t !== theme));
      return;
    }
    if (full) return;
    onChange([...selected, theme]);
  }

  function addDraft() {
    const theme = draft.trim();
    draft = "";
    if (theme === "" || selected.includes(theme) || full) return;
    onChange([...selected, theme]);
  }
</script>

<div class="themes">
  <div class="themes__head">
    <span class="themes__label" id="theme-picker-label">{m.theme_picker_label()}</span>
    <span class="themes__count" aria-live="polite">
      {#if fromAi > 0}
        {m.theme_picker_from_ai({ count: fromAi })}
      {:else}
        {m.theme_picker_count({ count: selected.length, max })}
      {/if}
    </span>
  </div>
  <div class="themes__chips" role="group" aria-labelledby="theme-picker-label">
    {#each chips as theme (theme)}
      <Button
        size="sm"
        variant="secondary"
        class={selected.includes(theme) ? "themes__chip is-on" : "themes__chip"}
        aria-pressed={selected.includes(theme)}
        disabled={!selected.includes(theme) && full}
        onclick={() => toggle(theme)}
      >
        {#if selected.includes(theme)}<Check aria-hidden="true" />{/if}
        {theme}
      </Button>
    {/each}
  </div>
  <div class="themes__own">
    <Input
      bind:value={draft}
      placeholder={m.theme_picker_placeholder()}
      aria-label={m.theme_picker_placeholder()}
      disabled={full}
      onkeydown={(event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        addDraft();
      }}
    />
    <Button
      size="icon"
      variant="secondary"
      aria-label={m.theme_picker_add()}
      disabled={full || draft.trim() === ""}
      onclick={addDraft}
    >
      <Plus aria-hidden="true" />
    </Button>
  </div>
</div>

<style>
  .themes {
    display: grid;
    gap: var(--field-gap);
  }

  .themes__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .themes__label,
  .themes__count {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
  }

  .themes__chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  /* A chosen theme is a cream chip with a tick. */
  :global(.btn.themes__chip.is-on),
  :global(.btn.themes__chip.is-on:hover) {
    background: var(--color-face);
    color: var(--color-face-ink);
  }

  .themes__own {
    display: flex;
    gap: var(--space-2);
  }

  .themes__own > :global(:first-child) {
    flex: 1;
  }
</style>
