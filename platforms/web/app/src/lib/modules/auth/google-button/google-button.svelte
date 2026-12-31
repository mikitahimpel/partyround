<script lang="ts">
  import { Exit } from "effect";
  import { page } from "$app/state";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { Button } from "@partyround/ui/button";
  import { googleSignInAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import GoogleMark from "./google-mark.svelte";
  import { googleReturnUrls } from "./google-return";

  type Props = {
    redirectTo?: string | null;
    oauthQuery?: string;
  };

  let { redirectTo = null, oauthQuery }: Props = $props();

  const googleSignIn = useAtomAction(googleSignInAtom);
  // The page is leaving for Google; the button stays busy until the browser has gone.
  let leaving = $state(false);
  let failed = $state(false);
  const busy = $derived(googleSignIn.isRunning || leaving);

  async function start() {
    if (busy) return;
    failed = false;
    const exit = await googleSignIn.trigger({
      ...googleReturnUrls(page.url.origin, redirectTo),
      oauthQuery,
    });
    if (Exit.isFailure(exit)) {
      failed = true;
      return;
    }
    leaving = true;
    window.location.assign(exit.value);
  }
</script>

{#if page.data?.googleSignIn}
  <div class="google-sign-in">
    <Button type="button" variant="outline" size="lg" disabled={busy} onclick={start}>
      <GoogleMark class="google-sign-in__mark" />
      {busy ? m.auth_google_loading() : m.auth_google_continue()}
    </Button>
    {#if failed}
      <p class="google-sign-in__error" role="alert">{m.auth_google_error()}</p>
    {/if}
    <p class="google-sign-in__divider"><span>{m.auth_google_divider()}</span></p>
  </div>
{/if}

<style>
  .google-sign-in {
    display: grid;
    gap: var(--space-3);
  }

  .google-sign-in :global(button) {
    width: 100%;
  }

  .google-sign-in :global(.google-sign-in__mark) {
    width: 1.125rem;
    height: 1.125rem;
    flex-shrink: 0;
  }

  .google-sign-in__error {
    margin: 0;
    color: var(--destructive);
    font-size: var(--text-sm);
  }

  .google-sign-in__divider {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    margin: 0;
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }

  .google-sign-in__divider::before,
  .google-sign-in__divider::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--border);
  }
</style>
