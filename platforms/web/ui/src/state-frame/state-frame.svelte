<script lang="ts" module>
  export type FrameStatus = "loading" | "empty" | "error" | "ready";
</script>

<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    status: FrameStatus;
    /**
     * The footprint every state takes: usually what the skeleton fills, such as
     * `calc(3 * var(--row-height))` for a three-row list. Empty and error centre in it, so the
     * page below does not move when data arrives.
     */
    minBlockSize: string;
    /** Accessible name of the busy region while loading. */
    loadingLabel: string;
    /** A skeleton shaped like the content. */
    loading: Snippet;
    empty: Snippet;
    error: Snippet;
    children: Snippet;
    class?: string;
  };

  let {
    status,
    minBlockSize,
    loadingLabel,
    loading,
    empty,
    error,
    children,
    class: className,
  }: Props = $props();
</script>

<div
  class="state-frame {className ?? ''}"
  data-slot="state-frame"
  data-status={status}
  style:--state-min-block-size={minBlockSize}
  aria-busy={status === "loading"}
  aria-label={status === "loading" ? loadingLabel : undefined}
  role={status === "loading" ? "status" : undefined}
>
  {#if status === "loading"}
    {@render loading()}
  {:else if status === "empty"}
    {@render empty()}
  {:else if status === "error"}
    {@render error()}
  {:else}
    {@render children()}
  {/if}
</div>

<style>
  .state-frame {
    display: grid;
    min-block-size: var(--state-min-block-size);
  }
</style>
