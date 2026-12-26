<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    children: Snippet;
    aside?: Snippet;
  };

  let { children, aside }: Props = $props();
</script>

<div class={["who-layout", aside !== undefined && "has-aside"]}>
  <div class="who-layout__main">
    {@render children()}
  </div>
  {#if aside}
    <aside class="who-layout__aside">
      {@render aside()}
    </aside>
  {/if}
</div>

<style>
  .who-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
    min-width: 0;
  }

  .who-layout__main {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    min-width: 0;
  }

  .who-layout__aside {
    display: none;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .who-layout.has-aside {
      grid-template-columns: minmax(0, 1fr) 18rem;
      align-items: start;
      gap: var(--space-8);
    }

    .who-layout__aside {
      position: sticky;
      top: var(--space-6);
      display: block;
    }
  }
</style>
