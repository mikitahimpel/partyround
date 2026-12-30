<script lang="ts">
  import { Toaster as SonnerToaster, type ToasterProps } from "svelte-sonner";

  type Props = Omit<ToasterProps, "containerAriaLabel"> & {
    /** The region's name for screen readers, in the page's language. */
    label: string;
  };

  let { position = "bottom-center", label, ...restProps }: Props = $props();

  // A toast clears the headers at the top and the action bar at the foot: it rises from the
  // bottom centre over the bar's height (two paddings round a large control, and its inset).
  const ABOVE_ACTION_BAR =
    "calc(var(--control-height-lg) + 2 * var(--action-bar-padding) + 2 * var(--action-bar-inset))";
</script>

<SonnerToaster
  {position}
  offset={{ bottom: ABOVE_ACTION_BAR }}
  mobileOffset={{ bottom: ABOVE_ACTION_BAR }}
  containerAriaLabel={label}
  closeButton={false}
  toastOptions={{ class: "ui-toast" }}
  {...restProps}
/>

<style>
  /* Sonner themes itself per data-sonner-theme; the extra type selector outranks it. */
  :global(html [data-sonner-toaster][data-sonner-theme]) {
    --normal-bg: var(--color-surface-overlay);
    --normal-border: var(--color-border);
    --normal-text: var(--color-foreground);
    --success-bg: var(--color-surface-overlay);
    --success-border: var(--color-border);
    --success-text: var(--color-foreground);
    --error-bg: var(--color-surface-overlay);
    --error-border: var(--color-border);
    --error-text: var(--color-foreground);
    --border-radius: var(--card-nested-radius);
    font-family: var(--font-sans);
  }
  :global(html [data-sonner-toast].ui-toast) {
    padding: var(--space-3) var(--space-3_5);
    border: 0;
    box-shadow: var(--card-elevation-hero);
    font-size: var(--text-body);
    letter-spacing: var(--text-body--letter-spacing);
  }
  :global([data-sonner-toast].ui-toast [data-description]) {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }
  :global([data-sonner-toast].ui-toast[data-type="success"] [data-icon]) {
    color: var(--color-success);
  }
  :global([data-sonner-toast].ui-toast[data-type="error"] [data-icon]) {
    color: var(--color-danger);
  }
</style>
