<script lang="ts">
  import { goto } from "$app/navigation";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { Button } from "@partyround/ui/button";
  import { clearCredentials, signOutAtom } from "$lib/core";
  import { buildAuthPageHref } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";
  import { ACCOUNT_PATH } from "./link-return";

  const registry = getAtomRegistry();
  const signOut = useAtomAction(signOutAtom);

  // A fresh sign-in opens a new window for changes; the login page brings the user back here.
  async function signInAgain() {
    if (signOut.isRunning) return;
    await signOut.trigger();
    clearCredentials(registry);
    await goto(buildAuthPageHref("/login", ACCOUNT_PATH));
  }
</script>

<!-- The card's own action while changes wait for a fresh sign-in. -->
<Button size="sm" disabled={signOut.isRunning} onclick={signInAgain}>
  {m.account_recent_action()}
</Button>
