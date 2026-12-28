<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { Kbd, type ShortcutKey } from "../kbd/index.ts";

  type Props = HTMLAttributes<HTMLSpanElement> & {
    keys?: ReadonlyArray<ShortcutKey>;
  };

  let { keys, class: className, children, ...restProps }: Props = $props();
</script>

<span data-slot="dropdown-menu-shortcut" class="ui-dropdown-shortcut {className ?? ''}" {...restProps}>
  {#if keys}
    <Kbd {keys} />
  {:else}
    {@render children?.()}
  {/if}
</span>

<style>
  .ui-dropdown-shortcut {
    display: inline-flex;
    margin-left: auto;
    padding-left: var(--space-4);
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
  }
</style>
