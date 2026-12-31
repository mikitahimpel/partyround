<script lang="ts">
  import type { Snippet } from "svelte";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";

  let { children }: { children: Snippet } = $props();
</script>

<!-- The account page takes the app's page column, like every other section: its header and
     notices across it, and on a wide screen its cards side by side. The page and its
     /dev/account preview share it, so the preview is the page. -->
<AppPage>
  <div class="account">
    <AppPageHeader title={m.account_title()} subtitle={m.account_subtitle()} />
    {@render children()}
  </div>
</AppPage>

<style>
  .account {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--page-gap);
    width: 100%;
  }

  @media (min-width: 1024px) {
    .account {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .account > :global(*) {
      grid-column: 1 / -1;
    }

    .account > :global(.section) {
      grid-column: auto;
    }
  }
</style>
