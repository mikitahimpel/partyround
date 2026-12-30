<script lang="ts">
  const DEFAULT_SIZE = 18;

  let { color, size = DEFAULT_SIZE }: { color: string; size?: number } = $props();
</script>

<!-- A player's or an answer's colour, as a dot before its name. -->
<span
  class="accent-dot"
  aria-hidden="true"
  style="width: {size}px; height: {size}px; background: {color}"
></span>

<style>
  .accent-dot {
    flex-shrink: 0;
    border-radius: 50%;
  }
</style>
