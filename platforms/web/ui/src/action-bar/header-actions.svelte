<script lang="ts">
  import { headerActionsSlot } from "./header-actions-slot.svelte";

  const slot = headerActionsSlot();
</script>

<!-- A long form's steps, lent by its ActionBar to the page header on a wide screen: always in
     view at the top, over nothing. A phone docks the bar instead, so here they are hidden. -->
{#if slot?.content}
  <div class="header-actions" data-slot="header-actions">{@render slot.content()}</div>
{/if}

<style>
  .header-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .header-actions :global(.btn[data-slot="button"]) {
    --btn-height: var(--control-height-md);
    padding: 0 var(--space-5);
    font-size: var(--text-body);
  }

  @media (max-width: 479px) {
    .header-actions {
      display: none;
    }
  }
</style>
