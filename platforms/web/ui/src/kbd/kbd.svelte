<script lang="ts">
  import { onMount } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { currentPlatform } from "./platform.ts";
  import { shortcutLabels, type KeyboardPlatform, type ShortcutKey } from "./shortcut.ts";

  type Props = HTMLAttributes<HTMLElement> & {
    keys?: ReadonlyArray<ShortcutKey>;
  };

  let { keys, class: className, children, ...restProps }: Props = $props();

  // The server cannot know the platform; settle it after hydration to avoid a mismatch.
  let platform = $state<KeyboardPlatform>("apple");
  const labels = $derived(keys ? shortcutLabels(keys, platform) : []);

  onMount(() => {
    platform = currentPlatform();
  });
</script>

{#if keys}
  <span class="ui-kbd-group {className ?? ''}" {...restProps}>
    {#each labels as label, index (index)}
      <kbd class="ui-kbd">{label}</kbd>
    {/each}
  </span>
{:else}
  <kbd class="ui-kbd {className ?? ''}" {...restProps}>{@render children?.()}</kbd>
{/if}

<style>
  .ui-kbd-group {
    display: inline-flex;
    gap: var(--space-1);
  }
  .ui-kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--space-5);
    height: var(--space-5);
    padding: 0 var(--space-1);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xs);
    background: var(--color-fill);
    color: var(--color-foreground-muted);
    font-family: var(--font-sans);
    font-size: var(--text-micro);
    font-weight: var(--text-micro--font-weight);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
</style>
