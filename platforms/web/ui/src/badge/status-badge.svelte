<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import Badge, { type BadgeVariant } from "./badge.svelte";

  type Props = HTMLAttributes<HTMLSpanElement> & {
    variant?: BadgeVariant;
    /** A slow breath on the dot: something is happening right now. */
    pulse?: boolean;
  };

  let { variant = "neutral", pulse = false, children, ...restProps }: Props = $props();
</script>

<Badge {variant} {...restProps}>
  <i class={["status-badge__dot", pulse && "is-pulsing"]} aria-hidden="true"></i>
  <span class="status-badge__label">{@render children?.()}</span>
</Badge>

<style>
  .status-badge__dot {
    flex-shrink: 0;
    width: var(--space-1_5);
    height: var(--space-1_5);
    background: currentColor;
    border-radius: var(--pill-radius);
  }

  /* The badge keeps its own type wherever it sits, even inside an uppercase eyebrow. */
  .status-badge__label {
    letter-spacing: normal;
    text-transform: none;
  }

  .status-badge__dot.is-pulsing {
    animation: status-badge-breathe 2.4s var(--ease-in-out) infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .status-badge__dot.is-pulsing {
      animation: none;
    }
  }

  @keyframes status-badge-breathe {
    50% {
      opacity: 0.35;
    }
  }
</style>
