<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";
  import type { Snippet } from "svelte";
  import { Kbd, type ShortcutKey } from "../kbd/index.ts";

  type Props = CommandPrimitive.ItemProps & {
    icon?: Snippet;
    hint?: string;
    shortcut?: ReadonlyArray<ShortcutKey>;
  };

  let {
    ref = $bindable(null),
    icon,
    hint,
    shortcut,
    class: className,
    children,
    ...restProps
  }: Props = $props();
</script>

<CommandPrimitive.Item bind:ref class="ui-command-item {className ?? ''}" {...restProps}>
  {#if icon}
    <span class="ui-command-item-icon">{@render icon()}</span>
  {/if}
  <span class="ui-command-item-label">{@render children?.()}</span>
  {#if hint}
    <span class="ui-command-item-hint">{hint}</span>
  {/if}
  {#if shortcut}
    <Kbd keys={shortcut} />
  {/if}
</CommandPrimitive.Item>

<style>
  :global(.ui-command-item) {
    display: flex;
    align-items: center;
    gap: var(--space-2_5);
    height: var(--space-10);
    padding: 0 var(--space-2);
    border-radius: calc(var(--radius-xl) - var(--space-2));
    color: var(--color-foreground);
    font-size: var(--text-body);
    letter-spacing: var(--text-body--letter-spacing);
    cursor: default;
    user-select: none;
  }
  :global(.ui-command-item[data-selected]) {
    background: var(--color-fill-active);
  }
  :global(.ui-command-item[data-disabled]) {
    opacity: 0.45;
  }
  .ui-command-item-icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: var(--space-6);
    height: var(--space-6);
    border-radius: var(--radius-sm);
    background: var(--color-fill-hover);
    color: var(--color-foreground-muted);
  }
  .ui-command-item-icon :global(svg) {
    width: var(--space-3_5);
    height: var(--space-3_5);
  }
  .ui-command-item-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ui-command-item-hint {
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
  }
</style>
