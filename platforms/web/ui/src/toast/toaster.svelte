<script lang="ts">
  import { Toaster as SonnerToaster, type ToasterProps } from "svelte-sonner";

  type Props = Omit<ToasterProps, "containerAriaLabel"> & {
    /** The region's name for screen readers, in the page's language. */
    label: string;
  };

  let { position = "bottom-center", label, ...restProps }: Props = $props();

  // A toast rests near the window's foot, and rises over the action bar only on a page that has
  // one (see --toast-offset below), so it never floats over empty space.
  const TOAST_OFFSET = "var(--toast-offset)";
</script>

<SonnerToaster
  {position}
  offset={{ bottom: TOAST_OFFSET }}
  mobileOffset={{ bottom: TOAST_OFFSET }}
  containerAriaLabel={label}
  closeButton={false}
  toastOptions={{ class: "ui-toast" }}
  {...restProps}
/>

<style>
  :global(:root) {
    --toast-offset: calc(var(--space-6) + env(safe-area-inset-bottom, 0px));
  }
  /* Just over the bar: its measured height (ActionBar publishes it on the root, one row or two),
     its inset from the edge and a small gap. Before the first measure, one row of a large
     control in two paddings stands in. */
  :global(:root:has([data-slot="action-bar"])) {
    --toast-offset: calc(
      var(
          --action-bar-live-height,
          calc(var(--control-height-lg) + 2 * var(--action-bar-padding))
        ) +
        var(--action-bar-inset) + var(--space-3) + env(safe-area-inset-bottom, 0px)
    );
  }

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
  /* The action is a capsule like every other control, sized to sit inside the toast. */
  :global(html [data-sonner-toast].ui-toast [data-button]) {
    height: var(--control-height-sm);
    padding-inline: var(--space-3_5);
    border-radius: var(--control-radius);
    font-size: var(--text-callout);
    font-weight: 600;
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
