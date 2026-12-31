<script lang="ts">
  import { page } from "$app/state";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { EmailCard, SignInMethodsCard, type AccountView } from "$lib/modules/account";
  import * as m from "$lib/paraglide/messages";

  // /dev/account previews the account page's cards: ?recent=0 shows the session that must sign
  // in again before it changes anything, &google=0 an account with only its password.
  const recent = $derived(page.url.searchParams.get("recent") !== "0");
  const withGoogle = $derived(page.url.searchParams.get("google") !== "0");

  const view: AccountView = $derived({
    email: "alex@example.com",
    emailVerified: true,
    rows: [
      { provider: "password", methodId: "m-password", canUnlink: withGoogle },
      { provider: "google", methodId: withGoogle ? "m-google" : null, canUnlink: true },
    ],
    canLinkGoogle: !withGoogle,
    canSetPassword: false,
    recent,
    canConfirmEmail: false,
    lastMethod: !withGoogle,
  });
</script>

<svelte:head>
  <title>Account preview</title>
</svelte:head>

<AppPage>
  <AppPageHeader title={m.account_title()} subtitle={m.account_subtitle()} />
  <SignInMethodsCard {view} onNotice={() => {}} />
  <EmailCard {view} onNotice={() => {}} />
</AppPage>
