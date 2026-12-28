<script lang="ts" module>
  /** Attributes the field hands to its control so the label, help and error are announced. */
  export type FieldControlAttributes = {
    readonly id: string;
    readonly "aria-describedby": string | undefined;
    readonly "aria-invalid": "true" | undefined;
  };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** The control's id; the label points at it and the help text hangs off it. */
    id: string;
    label: string;
    /**
     * `control` labels one form control with a `<label for>`. `group` labels a composite control
     * that names itself (a segmented control, a list of options) with a plain caption.
     */
    kind?: "control" | "group";
    help?: string;
    error?: string;
    /** Right side of the label row: a counter, a hint or a small action. */
    trailing?: Snippet;
    class?: string;
    children: Snippet<[FieldControlAttributes]>;
  };

  let {
    id,
    label,
    kind = "control",
    help,
    error,
    trailing,
    class: className,
    children,
  }: Props = $props();

  const messageId = $derived(`${id}-message`);
  const message = $derived(error ?? help);
  const attributes: FieldControlAttributes = $derived({
    id,
    "aria-describedby": message ? messageId : undefined,
    "aria-invalid": error ? "true" : undefined,
  });
</script>

<div class="field {className ?? ''}" data-slot="field" data-invalid={error ? "" : undefined}>
  <div class="field__label-row">
    {#if kind === "control"}
      <label class="field__label" for={id}>{label}</label>
    {:else}
      <span class="field__label" id="{id}-label">{label}</span>
    {/if}
    {#if trailing}<span class="field__trailing">{@render trailing()}</span>{/if}
  </div>
  {@render children(attributes)}
  {#if message}
    <p class="field__message" id={messageId} role={error ? "alert" : undefined}>{message}</p>
  {/if}
</div>

<style>
  /* Label, control and message stack on one gap, so every field in the app has the same rhythm
     and its left edge is the control's left edge. */
  .field {
    display: grid;
    gap: var(--field-gap);
    min-width: 0;
  }
  .field__label-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
    min-width: 0;
  }
  .field__label {
    color: var(--color-foreground);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }
  .field__trailing {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
    font-variant-numeric: tabular-nums;
  }
  .field__message {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }
  .field[data-invalid] .field__message {
    color: var(--color-danger-text);
  }
</style>
