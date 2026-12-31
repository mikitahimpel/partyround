<script lang="ts">
  import Row from "./row.svelte";
  import { Skeleton } from "../skeleton";

  type Props = {
    /** Draws the media column's placeholder, a mark's rounded square; without it the column
        stays empty so the text still lines up. */
    media?: boolean;
    /** Draws a badge's placeholder on the trailing edge. */
    badge?: boolean;
  };

  let { media = true, badge = false }: Props = $props();
</script>

<!-- A Row still loading: the same geometry and data-slot, its text and media greyed out, so the
     list keeps its place when the rows arrive. -->
{#snippet title()}<Skeleton width="40%" height="var(--space-4)" />{/snippet}
{#snippet detail()}<Skeleton width="62%" height="var(--space-3)" />{/snippet}

{#if media}
  <Row {title} {detail}>
    {#snippet leading()}
      <Skeleton width="var(--space-10)" height="var(--space-10)" radius="var(--mark-radius)" />
    {/snippet}
    {#snippet trailing()}
      {#if badge}
        <Skeleton width="var(--space-12)" height="var(--space-5)" radius="var(--badge-radius)" />
      {/if}
    {/snippet}
  </Row>
{:else}
  <Row {title} {detail} indented />
{/if}
