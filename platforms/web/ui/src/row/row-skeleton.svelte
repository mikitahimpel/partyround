<script lang="ts">
  import Row from "./row.svelte";
  import { Skeleton } from "../skeleton";

  type Props = {
    /** Draws the media column's placeholder, a mark's rounded square; without it the column
        stays empty so the text still lines up. */
    media?: boolean;
    /** Draws a badge's placeholder on the trailing edge. */
    badge?: boolean;
    /** The loaded row moves its badge under the detail line on a phone; so does the skeleton,
        so the row keeps its height when it arrives. */
    badgeBelowOnPhone?: boolean;
  };

  let { media = true, badge = false, badgeBelowOnPhone = false }: Props = $props();
</script>

<!-- A Row still loading: the same geometry and data-slot, its text and media greyed out, so the
     list keeps its place when the rows arrive. -->
{#snippet badgeShape()}
  <Skeleton width="var(--space-12)" height="var(--space-5)" radius="var(--badge-radius)" />
{/snippet}
{#snippet title()}
  {#if badge && badgeBelowOnPhone}
    <span class="row-skeleton__line"><Skeleton width="40%" height="var(--space-4)" /></span>
  {:else}
    <Skeleton width="40%" height="var(--space-4)" />
  {/if}
{/snippet}
{#snippet detail()}
  {#if badge && badgeBelowOnPhone}
    <span class="row-skeleton__line"><Skeleton width="62%" height="var(--space-3)" /></span>
  {:else}
    <Skeleton width="62%" height="var(--space-3)" />
  {/if}
  {#if badge && badgeBelowOnPhone}
    <span class="row-skeleton__badge-below">{@render badgeShape()}</span>
  {/if}
{/snippet}

{#if media}
  <Row {title} {detail}>
    {#snippet leading()}
      <Skeleton width="var(--space-10)" height="var(--space-10)" radius="var(--mark-radius)" />
    {/snippet}
    {#snippet trailing()}
      {#if badge}
        <span class={badgeBelowOnPhone ? "row-skeleton__badge-beside" : undefined}>
          {@render badgeShape()}
        </span>
      {/if}
    {/snippet}
  </Row>
{:else}
  <Row {title} {detail} indented />
{/if}

<style>
  .row-skeleton__badge-below {
    display: none;
  }

  @media (max-width: 639px) {
    .row-skeleton__badge-beside {
      display: none;
    }

    /* On a phone the loaded title and detail are lines of text with the badge under them: each
       bar takes its line's height, so the skeleton row is as tall as the loaded one. */
    .row-skeleton__line {
      display: flex;
      align-items: center;
      height: 1lh;
    }

    .row-skeleton__badge-below {
      display: flex;
      flex-basis: 100%;
      margin-top: var(--space-1);
    }
  }
</style>
