<script lang="ts" module>
  import { cn, type WithElementRef } from "$lib/ui/utils.js";
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from "svelte/elements";
  import { type VariantProps, tv } from "tailwind-variants";

  export const buttonVariants = tv({
    base: "focus-visible:border-ring active:translate-y-px focus-visible:ring-ring/45 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold outline-none transition-all duration-200 focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    variants: {
      variant: {
        default:
          "bg-neutral-950 text-white shadow-[0_18px_36px_rgba(16,16,20,0.18)] hover:bg-neutral-800",
        destructive:
          "bg-red-600 text-white shadow-[0_18px_36px_rgba(220,38,38,0.18)] hover:bg-red-500 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        outline:
          "border border-neutral-950/12 bg-white/45 text-neutral-950 backdrop-blur hover:bg-white/80 dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
        secondary:
          "border border-neutral-950/10 bg-white text-neutral-950 shadow-[0_14px_30px_rgba(16,16,20,0.08)] hover:border-neutral-950/18 hover:bg-neutral-50",
        ghost:
          "text-neutral-700 hover:bg-neutral-950/5 hover:text-neutral-950 dark:hover:bg-accent/50",
        link: "h-auto rounded-none p-0 text-neutral-950 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 rounded-lg px-5 py-2.5 text-sm has-[>svg]:px-4",
        sm: "h-9 gap-1.5 rounded-lg px-3.5 text-sm has-[>svg]:px-3",
        lg: "h-12 rounded-lg px-6 text-base has-[>svg]:px-5",
        icon: "size-10 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  });

  export type ButtonVariant = VariantProps<typeof buttonVariants>["variant"];
  export type ButtonSize = VariantProps<typeof buttonVariants>["size"];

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
    class={cn(buttonVariants({ variant, size }), className)}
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
    data-slot="button"
    class={cn(buttonVariants({ variant, size }), className)}
    {type}
    {disabled}
    {...restProps}
  >
    {@render children?.()}
  </button>
{/if}
