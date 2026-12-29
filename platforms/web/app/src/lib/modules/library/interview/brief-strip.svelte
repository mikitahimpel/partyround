<script lang="ts">
  import * as m from "$lib/paraglide/messages";

  type Props = {
    /** The settled values of the brief, in topic order. */
    settled: ReadonlyArray<string>;
    /** One row that scrolls sideways, where the strip must stay one line tall (a phone's chat). */
    scroll?: boolean;
    class?: string;
  };

  let { settled, scroll = false, class: className }: Props = $props();
</script>

<!-- The brief in one line of chips: at the top of the chat on a phone, and above the plan once
     the plan has taken the brief's place. -->
<div class={["strip", scroll && "is-scroll", className]} role="group" aria-label={m.library_brief_title()}>
  <span class="strip__label">{m.library_brief_so_far()}</span>
  {#each settled as value, index (index)}
    <span class="strip__chip">{value}</span>
  {/each}
</div>

<style>
  .strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--space-7);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .strip.is-scroll {
    flex-wrap: nowrap;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }

  .strip.is-scroll > * {
    flex-shrink: 0;
  }

  .strip__label {
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
  }

  .strip__chip {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    min-height: var(--space-6);
    padding: 0 var(--space-2_5);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    background: var(--color-fill);
    border-radius: var(--pill-radius);
  }
</style>
