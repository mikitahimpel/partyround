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
        <i class="role-suggestions__dot" aria-hidden="true"></i>
        <span>{suggestion}</span>
      </button>
    {/each}
  </div>
{/if}

<style>
  .role-suggestions__loading {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }

  .role-suggestions__loading-text {
    color: rgba(16, 16, 20, 0.5);
    font-size: 0.84rem;
    font-weight: 600;
    line-height: 1;
  }

  /* Tag list, not filter pills. Square-cornered cards with a leading dot —
     reads as deck entries you can pull, not a SaaS filter bar. */
  .role-suggestions__list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .role-suggestions__chip {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    height: 2.1rem;
    padding: 0 0.78rem 0 0.7rem;
    color: rgba(16, 16, 20, 0.7);
    background: rgba(255, 255, 255, 0.55);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius-sm);
    font-family:
      "ui-monospace",
      "SFMono-Regular",
      "SF Mono",
      Menlo,
      Consolas,
      monospace;
    font-size: 0.78rem;
    font-weight: 580;
    line-height: 1;
    letter-spacing: 0;
    cursor: pointer;
    transition:
      color 200ms var(--ease-out),
      background 200ms var(--ease-out),
      border-color 200ms var(--ease-out),
      transform 200ms var(--ease-out);
  }

  .role-suggestions__dot {
    width: 0.36rem;
    height: 0.36rem;
    background: rgba(35, 183, 210, 0.42);
    border-radius: 999px;
    transition: background 200ms var(--ease-out);
  }

  .role-suggestions__chip:hover {
    color: #101014;
    background: rgba(255, 255, 255, 0.95);
    border-color: rgba(35, 183, 210, 0.42);
    transform: translateY(-1px);
  }

  .role-suggestions__chip:hover .role-suggestions__dot {
    background: #23b7d2;
    box-shadow: 0 0 0 3px rgba(35, 183, 210, 0.22);
  }

  .role-suggestions__chip:active {
    transform: translateY(0);
  }
</style>
