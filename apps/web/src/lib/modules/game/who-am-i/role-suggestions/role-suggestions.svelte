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
  <div class="flex items-center justify-center gap-2 py-4" data-testid="loading-indicator">
    <span class="text-muted-foreground text-sm">{m.game_whoami_suggestions_loading()}</span>
  </div>
{:else if suggestions.length > 0}
  <div class="flex flex-wrap gap-2" data-testid="suggestions-list">
    {#each suggestions as suggestion}
      <button
        type="button"
        class="rounded-full border border-border bg-card px-3 py-1.5 text-sm transition-colors hover:bg-primary hover:text-primary-foreground"
        onclick={() => onSelect(suggestion)}
      >
        {suggestion}
      </button>
    {/each}
  </div>
{/if}
