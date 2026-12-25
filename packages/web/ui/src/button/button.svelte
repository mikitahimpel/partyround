<script lang="ts" module>
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from "svelte/elements";
  import type { WithElementRef } from "$lib/ui/utils.js";

  export type ButtonVariant =
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link";
  export type ButtonSize = "default" | "sm" | "lg" | "icon";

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
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    white-space: nowrap;
    font-weight: var(--font-semibold);
    outline: none;
    border: 0;
    cursor: pointer;
    transition: all var(--duration-base);
    background: transparent;
    -webkit-tap-highlight-color: transparent;
  }
  .btn:focus-visible {
    border-color: var(--ring);
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--ring) 45%, transparent);
  }
  .btn:active {
    transform: translateY(1px);
  }
  .btn[disabled],
  .btn[aria-disabled="true"] {
    pointer-events: none;
    opacity: 0.5;
  }
  .btn[aria-invalid="true"] {
    border-color: var(--destructive);
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--destructive) 20%, transparent);
  }
  .btn :global(svg) {
    pointer-events: none;
    flex-shrink: 0;
  }
  .btn :global(svg:not([class*="size-"])) {
    width: var(--space-4);
    height: var(--space-4);
  }

  /* Variants */
  .variant-default {
    background: #0a0a0a;
    color: #ffffff;
    box-shadow: var(--shadow-xl);
  }
  .variant-default:hover {
    background: #262626;
  }

  .variant-destructive {
    background: #dc2626;
    color: #ffffff;
    box-shadow: 0 18px 36px rgba(220, 38, 38, 0.18);
  }
  .variant-destructive:hover {
    background: #ef4444;
  }
  .variant-destructive:focus-visible {
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--destructive) 20%, transparent);
  }

  .variant-outline {
    border: 1px solid rgba(10, 10, 10, 0.12);
    background: rgba(255, 255, 255, 0.45);
    color: #0a0a0a;
    backdrop-filter: blur(8px);
  }
  .variant-outline:hover {
    background: rgba(255, 255, 255, 0.8);
  }

  .variant-secondary {
    border: 1px solid rgba(10, 10, 10, 0.1);
    background: #ffffff;
    color: #0a0a0a;
    box-shadow: var(--shadow-lg);
  }
  .variant-secondary:hover {
    border-color: rgba(10, 10, 10, 0.18);
    background: #fafafa;
  }

  .variant-ghost {
    color: #404040;
  }
  .variant-ghost:hover {
    background: rgba(10, 10, 10, 0.05);
    color: #0a0a0a;
  }

  .variant-link {
    height: auto;
    border-radius: 0;
    padding: 0;
    color: #0a0a0a;
    text-underline-offset: 4px;
  }
  .variant-link:hover {
    text-decoration: underline;
  }

  /* Sizes */
  .size-default {
    height: var(--space-11);
    border-radius: var(--radius-lg);
    padding: var(--space-2_5) var(--space-5);
    font-size: var(--text-sm);
  }
  .size-default:has(> :global(svg)) {
    padding-left: var(--space-4);
    padding-right: var(--space-4);
  }

  .size-sm {
    height: var(--space-9);
    gap: var(--space-1_5);
    border-radius: var(--radius-lg);
    padding-left: var(--space-3_5);
    padding-right: var(--space-3_5);
    font-size: var(--text-sm);
  }
  .size-sm:has(> :global(svg)) {
    padding-left: var(--space-3);
    padding-right: var(--space-3);
  }

  .size-lg {
    height: var(--space-12);
    border-radius: var(--radius-lg);
    padding: 0 var(--space-6);
    font-size: var(--text-base);
  }
  .size-lg:has(> :global(svg)) {
    padding-left: var(--space-5);
    padding-right: var(--space-5);
  }

  .size-icon {
    width: var(--space-10);
    height: var(--space-10);
    border-radius: var(--radius-lg);
  }

  /* Dark mode */
  :global(.dark) .variant-outline {
    background: color-mix(in oklch, var(--input) 30%, transparent);
    border-color: var(--input);
  }
  :global(.dark) .variant-outline:hover {
    background: color-mix(in oklch, var(--input) 50%, transparent);
  }
  :global(.dark) .variant-ghost:hover {
    background: color-mix(in oklch, var(--accent) 50%, transparent);
  }
  :global(.dark) .btn[aria-invalid="true"] {
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--destructive) 40%, transparent);
  }
  :global(.dark) .variant-destructive:focus-visible {
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--destructive) 40%, transparent);
  }
</style>
