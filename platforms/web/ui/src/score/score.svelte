<script lang="ts">
  type Props = {
    /** The number shown: points, a total, "+300", "3/3". */
    value: number | string;
    class?: string;
  };

  let { value, class: className }: Props = $props();
</script>

<!-- A score is one unbreakable word in fixed-width digits: it never wraps in the middle
     ("10/0") and its column doesn't jitter as numbers change. Size and colour come from the
     place that shows it. -->
<span class={["score", className]} data-slot="score">{value}</span>

<style>
  .score {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
</style>
