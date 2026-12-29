<script lang="ts" module>
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
  import type { WithElementRef } from "../utils/types.ts";

  export type ButtonVariant =
    | "default"
    | "accent"
    | "secondary"
    | "outline"
    | "ghost"
    | "destructive"
    | "link";
  export type ButtonSize = "sm" | "default" | "lg" | "icon" | "icon-sm";

  export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
    WithElementRef<HTMLAnchorAttributes> & {
      variant?: ButtonVariant;
      size?: ButtonSize;
    };
</script>

<script lang="ts">
  let {
    class: className,
    variant = "default",
    size = "default",
    ref = $bindable(null),
    href = undefined,
    type = "button",
    disabled,
    children,
    ...restProps
  }: ButtonProps = $props();
</script>

{#if href}
  <a
    bind:this={ref}
    data-slot="button"
    class="btn variant-{variant} size-{size} {className ?? ''}"
    href={disabled ? undefined : href}
    aria-disabled={disabled}
    role={disabled ? "link" : undefined}
    tabindex={disabled ? -1 : undefined}
    {...restProps}
  >
    {@render children?.()}
  </a>
{:else}
  <button
    bind:this={ref}
    class="btn variant-{variant} size-{size} {className ?? ''}"
    data-slot="button"
    {type}
    {disabled}
    {...restProps}
  >
    {@render children?.()}
  </button>
{/if}

<style>
  .btn {
    --btn-height: var(--control-height-md);
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    height: var(--btn-height);
    padding: 0 var(--space-3_5);
    border: 1px solid transparent;
    border-radius: var(--control-radius);
    background: transparent;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    letter-spacing: var(--text-body--letter-spacing);
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    transition:
      background-color var(--duration-fast) ease,
      border-color var(--duration-fast) ease,
      color var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-out);
  }
  .btn:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }
  .btn:active {
    transform: scale(0.97);
  }
  .btn[disabled],
  .btn[aria-disabled="true"] {
    pointer-events: none;
    opacity: 0.45;
  }
  /* A filled button faded to 45% turns into a grey slab; disabled, it becomes a quiet fill with
     subtle text instead, the same in both themes. */
  :is(.variant-default, .variant-accent, .variant-secondary, .variant-destructive):is(
      [disabled],
      [aria-disabled="true"]
    ) {
    border-color: transparent;
    background: var(--color-fill);
    color: var(--color-foreground-subtle);
    opacity: 1;
  }
  .btn[aria-invalid="true"] {
    border-color: var(--color-danger);
  }
  .btn :global(svg) {
    flex-shrink: 0;
    pointer-events: none;
  }
  .btn :global(svg:not([class*="size-"])) {
    width: var(--space-4);
    height: var(--space-4);
  }

  .variant-default {
    background: var(--color-primary);
    color: var(--color-primary-foreground);
  }
  .variant-accent {
    background: var(--color-accent);
    color: var(--color-accent-foreground);
  }
  /* Secondary sits beside inputs, which use `fill`; a stronger fill and border keep it from
     reading as a disabled field. */
  .variant-secondary {
    border-color: var(--color-border);
    background: var(--color-fill-hover);
    color: var(--color-foreground);
  }
  .variant-outline {
    border-color: var(--color-border-strong);
    background: transparent;
  }
  .variant-ghost {
    color: var(--color-foreground-muted);
  }
  .variant-destructive {
    background: var(--color-danger-soft);
    color: var(--color-danger-text);
  }
  .variant-link {
    height: auto;
    padding: 0;
    border-radius: 0;
    color: var(--color-accent-text);
    text-underline-offset: 4px;
  }

  @media (hover: hover) and (pointer: fine) {
    .variant-default:hover {
      background: var(--color-primary-hover);
    }
    .variant-accent:hover {
      background: var(--color-accent-hover);
    }
    .variant-secondary:hover,
    .variant-outline:hover {
      background: var(--color-fill-active);
    }
    .variant-ghost:hover {
      background: var(--color-fill);
      color: var(--color-foreground);
    }
    .variant-destructive:hover {
      background: var(--color-danger);
      color: var(--color-primary-foreground);
    }
    .variant-link:hover {
      text-decoration: underline;
    }
  }

  .size-sm {
    --btn-height: var(--control-height-sm);
    gap: var(--space-1_5);
    padding: 0 var(--space-2_5);
    font-size: var(--text-callout);
  }
  .size-lg {
    --btn-height: var(--control-height-lg);
    padding: 0 var(--space-5);
    font-size: var(--text-body-lg);
  }
  .size-icon,
  .size-icon-sm {
    width: var(--btn-height);
    padding: 0;
  }
  .size-icon-sm {
    --btn-height: var(--control-height-sm);
  }
</style>
