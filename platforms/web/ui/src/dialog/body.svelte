<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<!-- The only part of a dialog that scrolls: its header (title, close) and footer stay put. -->
<div data-slot="dialog-body" class="ui-dialog-body {className ?? ''}" {...restProps}>
  {@render children?.()}
</div>

<style>
  /* The track runs between the header and the footer, clear of the dialog's rounded corners:
     the body ends a corner radius above the dialog's edge when nothing follows it. */
  .ui-dialog-body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: var(--space-4);
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-inline: var(--dialog-padding) var(--dialog-scroll-padding-end);
    scrollbar-color: var(--color-border-strong) transparent;
    scrollbar-gutter: stable;
    scrollbar-width: thin;
  }

  /* With nothing under it, the body stops a corner's radius above the dialog's edge. */
  .ui-dialog-body:last-child {
    margin-bottom: calc(var(--dialog-radius) - var(--dialog-padding));
  }
</style>
