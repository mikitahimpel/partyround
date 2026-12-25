<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui";

  let { ref = $bindable(null), class: className, ...restProps }: DialogPrimitive.TitleProps =
    $props();
</script>

<DialogPrimitive.Title bind:ref class="ui-dialog-title {className ?? ''}" {...restProps} />

<style>
  :global(.ui-dialog-title) {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }
</style>
