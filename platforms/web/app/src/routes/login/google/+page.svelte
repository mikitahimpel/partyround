<script lang="ts">
  import { onMount } from "svelte";
  import { Exit } from "effect";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { saveCredentials, sessionCredentialsAtom } from "$lib/core";
  import { normalizeAuthRedirect } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";

  // Google returned here with better-auth's session cookie set; the app keeps its credentials
  // in storage, so the session is read once and saved before going on.
  const registry = getAtomRegistry();
  const readSession = useAtomAction(sessionCredentialsAtom);

  onMount(async () => {
    const redirectTo = normalizeAuthRedirect(page.url.searchParams.get("redirectTo"));
    const exit = await readSession.trigger(undefined);
    if (Exit.isFailure(exit)) {
      await goto(`/login?error=google&redirectTo=${encodeURIComponent(redirectTo)}`, {
        replaceState: true,
      });
      return;
    }
    saveCredentials(exit.value, registry);
    await goto(redirectTo, { replaceState: true });
  });
</script>

<svelte:head>
  <title>{m.auth_google_loading()}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main class="google-return" aria-busy="true">
  <p>{m.auth_google_loading()}</p>
</main>

<style>
  .google-return {
    display: grid;
    place-items: center;
    min-height: 60vh;
    color: var(--muted-foreground);
  }
</style>
