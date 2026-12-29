<script lang="ts">
  import { Skeleton } from "@partyround/ui/skeleton";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    suggestions: ReadonlyArray<string>;
    selected?: string;
    loading: boolean;
    onSelect: (role: string) => void;
  };

  let { suggestions, selected = "", loading, onSelect }: Props = $props();

  const SKELETON_WIDTHS = ["5.5rem", "8rem", "6.5rem", "7rem", "5rem", "7.5rem"];
</script>

{#if loading}
  <div class="role-suggestions" data-testid="loading-indicator" role="status">
    <span class="role-suggestions__sr">{m.game_whoami_suggestions_loading()}</span>
    {#each SKELETON_WIDTHS as width, index (index)}
      <Skeleton {width} height="var(--space-8)" radius="var(--control-radius)" />
    {/each}
  </div>
{:else if suggestions.length > 0}
  <div class="role-suggestions" data-testid="suggestions-list">
    {#each suggestions as suggestion (suggestion)}
      <button
        type="button"
        class="role-suggestions__chip"
        aria-pressed={suggestion === selected}
        onclick={() => onSelect(suggestion)}
      >
        {suggestion}
      </button>
    {/each}
  </div>
{/if}

<style>
  .role-suggestions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1_5);
  }

  .role-suggestions__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .role-suggestions__chip {
    display: inline-flex;
    align-items: center;
    height: var(--space-8);
    padding: 0 var(--space-3);
    color: var(--color-foreground);
    background: var(--color-fill);
    border: 1px solid var(--color-border);
    border-radius: var(--control-radius);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: 1;
    cursor: pointer;
    transition:
      background-color var(--duration-fast) ease,
      border-color var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-out);
  }

  .role-suggestions__chip:active {
    transform: scale(0.97);
  }

  .role-suggestions__chip:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .role-suggestions__chip[aria-pressed="true"] {
    color: var(--color-accent-text);
    background: var(--color-accent-soft);
    border-color: color-mix(in oklch, var(--color-accent) 45%, transparent);
  }

  @media (hover: hover) and (pointer: fine) {
    .role-suggestions__chip:hover {
      background: var(--color-fill-hover);
    }
  }

  @media (pointer: coarse) {
    .role-suggestions__chip {
      height: var(--space-11);
    }
  }
</style>
