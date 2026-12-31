<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** The field: an Input, or an Input with something inside it. */
    field: Snippet;
    /** Its one action: a Button with size="lg". */
    action: Snippet;
    /** A line about the field ("From 0 to 400"), kept under the field, never under the button. */
    note?: Snippet;
    /** The field holds a short amount, so it takes a few digits' width, not the row's. */
    short?: boolean;
  };

  let { field, action, note, short = false }: Props = $props();
</script>

<!-- A field and the button that sends it, as one control: the same height and the capsule
     radius on both. Side by side when the row is wide enough for a readable field and the whole
     label; on a phone the button goes under the field at the full width. -->
<div class="entry-row" data-short={short || undefined}>
  <div class="entry-row__grid">
    <div class="entry-row__field">
      {@render field()}
      {#if note}<div class="entry-row__note">{@render note()}</div>{/if}
    </div>
    <div class="entry-row__action">{@render action()}</div>
  </div>
</div>

<style>
  .entry-row {
    container-type: inline-size;
    min-width: 0;
  }

  .entry-row__grid {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .entry-row__field {
    display: grid;
    flex: 1 1 0;
    gap: var(--field-gap);
    min-width: 0;
  }

  .entry-row__note {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }

  .entry-row__field :global([data-slot="input"]) {
    --input-height: var(--control-height-lg);
    border-radius: var(--control-radius);
  }

  .entry-row__action :global(.btn) {
    width: 100%;
  }

  /* Below this the field would be squeezed beside the button and cut its placeholder. */
  @container (min-width: 28rem) {
    .entry-row__grid {
      flex-direction: row;
      align-items: flex-start;
    }

    .entry-row[data-short] .entry-row__field {
      flex: 0 1 var(--amount-field-width);
    }
  }
</style>
