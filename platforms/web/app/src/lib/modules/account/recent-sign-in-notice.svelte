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

<div class="recent" role="status">
  <div class="recent__text">
    <strong>{m.account_recent_title()}</strong>
    <p>{m.account_recent_body()}</p>
  </div>
  <Button variant="secondary" size="sm" disabled={signOut.isRunning} onclick={signInAgain}>
    {m.account_recent_action()}
  </Button>
</div>

<style>
  .recent {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-3_5);
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
  }

  .recent__text {
    display: grid;
    flex: 1 1 16rem;
    gap: var(--space-1);
  }

  .recent__text strong {
    color: var(--color-foreground);
    font-size: var(--text-body);
  }

  .recent__text p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
</style>
