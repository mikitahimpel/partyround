<script lang="ts">
  import { untrack } from "svelte";
  import { page } from "$app/state";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import { emailVerifiedOf } from "../password-reset";

  // The link may be opened in a browser that is signed out; the dashboard asks to sign in then.
  const verified = untrack(() => emailVerifiedOf(page.url.searchParams));
</script>

{#if verified}
  <AuthPanel title={m.auth_verified_title()} subtitle={m.auth_verified_body()}>
    <Button href="/app/dashboard" size="lg">{m.auth_verified_continue()}</Button>
  </AuthPanel>
{:else}
  <AuthPanel title={m.auth_verified_failed_title()} subtitle={m.auth_verified_failed_body()}>
    <Button href="/app/account" variant="secondary" size="lg">{m.nav_account()}</Button>
  </AuthPanel>
{/if}
