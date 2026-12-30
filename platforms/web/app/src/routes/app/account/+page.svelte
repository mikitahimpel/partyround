<script lang="ts">
  import { AccountPage } from "$lib/modules/account";
  import * as m from "$lib/paraglide/messages";
</script>

<svelte:head>
  <title>{m.account_head_title()}</title>
</svelte:head>

<AccountPage />
