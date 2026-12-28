<script lang="ts">
  import { Exit } from "effect";
  import { page } from "$app/state";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { Button } from "@partyround/ui/button";
  import { googleSignInAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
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
      <svg class="google-sign-in__mark" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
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

  .google-sign-in__mark {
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
