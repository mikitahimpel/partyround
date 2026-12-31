<script lang="ts">
  import type { Snippet } from "svelte";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";

  let { children }: { children: Snippet } = $props();
</script>

<!-- The account page's column: its header, then its cards, one gap apart. The page and its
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
    gap: var(--page-gap);
    width: 100%;
    max-width: 40rem;
  }
</style>
