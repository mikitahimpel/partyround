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
    | "link"
    | "quiet-danger";
  export type ButtonSize = "sm" | "default" | "lg" | "icon" | "icon-sm" | "chrome";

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
    padding: 0 var(--space-4);
    border: 0;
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
      var(--press-release),
      background-color var(--duration-fast) ease,
      color var(--duration-fast) ease;
  }
  /* Felt at once on pointer-down; the release springs back. */
  .btn:active {
    transform: scale(var(--press-scale));
    transition-duration: var(--duration-press);
    transition-timing-function: var(--ease-out);
  }
  .variant-default:active,
  .variant-accent:active {
    box-shadow: var(--face-elevation-pressed);
  }
  @media (prefers-reduced-motion: reduce) {
    .btn:active {
      transform: none;
    }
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
    background: var(--color-fill);
    color: var(--color-foreground-subtle);
    box-shadow: none;
    opacity: 1;
  }
  .btn[aria-invalid="true"] {
    box-shadow: inset 0 0 0 1.5px var(--color-danger);
  }
  .btn :global(svg) {
    flex-shrink: 0;
    pointer-events: none;
  }
  .btn :global(svg:not([class*="size-"])) {
    width: var(--space-4);
    height: var(--space-4);
  }

  /* The main action is a raised face; the others are quiet fills on the surface. */
  .variant-default {
    background: var(--color-primary);
    color: var(--color-primary-foreground);
    font-weight: var(--font-weight-semibold);
    box-shadow: var(--face-elevation);
  }
  .variant-accent {
    background: var(--color-accent);
    color: var(--color-accent-foreground);
    font-weight: var(--font-weight-semibold);
    box-shadow: var(--face-elevation);
  }
  /* Secondary sits beside fields, which are dark wells; a lighter fill keeps it reading as a
     control rather than a disabled field. */
  .variant-secondary,
  .variant-outline {
    background: var(--color-fill-hover);
    color: var(--color-foreground);
  }
  /* A destructive action that isn't the screen's point (Delete beside Save): the quiet capsule,
     with danger only in its text and icon. */
  .variant-quiet-danger {
    background: var(--color-fill-hover);
    color: var(--color-danger-text);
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
    .variant-quiet-danger:hover {
      background: color-mix(in oklch, var(--color-danger-text) 12%, transparent);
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
    padding: 0 var(--space-3);
    font-size: var(--text-callout);
  }
  /* A header bar's control: the chrome height, shared with the triggers and badges beside it. */
  .size-chrome {
    --btn-height: var(--chrome-control-height);
    gap: var(--space-2);
    min-width: var(--btn-height);
    padding: 0 var(--space-3);
    font-size: var(--text-callout);
  }
  .size-lg {
    --btn-height: var(--control-height-lg);
    padding: 0 var(--space-6);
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

  /* On a touch screen every button answers a finger-sized area, whatever it looks like: an
     invisible hit area reaches past a small button to the touch target. */
  @media (pointer: coarse) {
    .btn {
      position: relative;
    }

    .btn::after {
      position: absolute;
      inset: min(0px, (var(--btn-height) - var(--touch-target)) / 2);
      content: "";
    }
  }
</style>
