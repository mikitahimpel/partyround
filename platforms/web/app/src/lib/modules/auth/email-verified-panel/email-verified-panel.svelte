<script lang="ts">
  import { untrack } from "svelte";
  import { page } from "$app/state";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import { emailVerifiedOf } from "../password-reset";

  // The link may be opened in a browser that is signed out; the dashboard asks to sign in then.
  const verified = untrack(() => emailVerifiedOf(page.url.searchParams));
  const title = verified ? m.auth_verified_title() : m.auth_verified_failed_title();
  const body = verified ? m.auth_verified_body() : m.auth_verified_failed_body();
</script>

<!-- Inside the auth hero the panel's own heading is hidden, so the body is part of the panel. -->
<AuthPanel {title} subtitle={body}>
  <p class="verified__body" role="status">{body}</p>
  {#if verified}
    <Button href="/app/dashboard" size="lg">{m.auth_verified_continue()}</Button>
  {:else}
    <Button href="/app/account" variant="secondary" size="lg">{m.nav_account()}</Button>
  {/if}
</AuthPanel>

<style>
  .verified__body {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
</style>
