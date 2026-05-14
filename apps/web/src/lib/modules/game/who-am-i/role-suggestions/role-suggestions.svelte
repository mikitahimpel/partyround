<script lang="ts">
  import * as m from "$lib/paraglide/messages";

  type Props = {
    suggestions: string[];
    onSelect: (role: string) => void;
    loading: boolean;
  };
  let { suggestions, onSelect, loading }: Props = $props();
</script>

{#if loading}
  <div class="role-suggestions__loading" data-testid="loading-indicator">
    <span class="role-suggestions__loading-text">{m.game_whoami_suggestions_loading()}</span>
  </div>
{:else if suggestions.length > 0}
  <div class="role-suggestions__list" data-testid="suggestions-list">
    {#each suggestions as suggestion}
      <button
        type="button"
        class="role-suggestions__chip"
        onclick={() => onSelect(suggestion)}
      >
        {suggestion}
      </button>
    {/each}
  </div>
{/if}

<style>
  .role-suggestions__loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding-top: var(--space-4);
    padding-bottom: var(--space-4);
  }
  .role-suggestions__loading-text {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
    line-height: var(--leading-sm);
  }
  .role-suggestions__list {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .role-suggestions__chip {
    border-radius: var(--radius-full);
    border: 1px solid var(--border);
    background-color: var(--card);
    padding-left: var(--space-3);
    padding-right: var(--space-3);
    padding-top: var(--space-1_5);
    padding-bottom: var(--space-1_5);
    font-size: var(--text-sm);
    line-height: var(--leading-sm);
    transition: background-color var(--duration-base) var(--ease-out),
      color var(--duration-base) var(--ease-out);
    cursor: pointer;
  }
  .role-suggestions__chip:hover {
    background-color: var(--primary);
    color: var(--primary-foreground);
  }
</style>
