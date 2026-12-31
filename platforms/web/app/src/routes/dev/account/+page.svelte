<script lang="ts">
  import { page } from "$app/state";
  import {
    AccountLayout,
    AccountSkeleton,
    EmailCard,
    SignInMethodsCard,
    type AccountView,
  } from "$lib/modules/account";

  // /dev/account previews the account page's cards: ?recent=0 shows the session that must sign
  // in again before it changes anything, ?google=0 an account with only its password,
  // ?verified=0 an address still to confirm, ?loading=1 the page while the account loads.
  const recent = $derived(page.url.searchParams.get("recent") !== "0");
  const withGoogle = $derived(page.url.searchParams.get("google") !== "0");
  const verified = $derived(page.url.searchParams.get("verified") !== "0");
  const loading = $derived(page.url.searchParams.get("loading") === "1");

  const view: AccountView = $derived({
    email: "alex@example.com",
    emailVerified: verified,
    rows: [
      { provider: "password", methodId: "m-password", canUnlink: withGoogle },
      { provider: "google", methodId: withGoogle ? "m-google" : null, canUnlink: true },
    ],
    canLinkGoogle: !withGoogle,
    canSetPassword: false,
    recent,
    canConfirmEmail: !verified,
    lastMethod: !withGoogle,
  });
</script>

<svelte:head>
  <title>Account preview</title>
</svelte:head>

<AccountLayout>
  {#if loading}
    <AccountSkeleton />
  {:else}
    <SignInMethodsCard {view} onNotice={() => {}} />
    <EmailCard {view} onNotice={() => {}} />
  {/if}
</AccountLayout>
