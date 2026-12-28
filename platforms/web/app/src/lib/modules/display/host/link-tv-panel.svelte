<script lang="ts">
  import { page } from "$app/state";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import {
    confirmDisplayLinkAtom,
    credentialsAtom,
    LINKED_DISPLAYS_KEY,
  } from "@partyround/client-session";
  import { Alert } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { isGuest } from "$lib/core";
  import { buildAuthPageHref } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";
  import { linkOutcomeOf } from "./link-outcome";
  import { normalizePairingCode, validPairingCode } from "./pairing-code";

  // The code the TV put in its QR; empty when the host typed the short address by hand.
  let { initialCode = "" }: { initialCode?: string } = $props();

  const DASHBOARD = "/app/dashboard";

  // svelte-ignore state_referenced_locally
  let typed = $state(normalizePairingCode(initialCode));
  const credentials = fromAtom(credentialsAtom);
  const link = useAtomAction(confirmDisplayLinkAtom);

  const code = $derived(validPairingCode(typed));
  const outcome = $derived(linkOutcomeOf(link.result));
  const guest = $derived(isGuest(credentials.current) || outcome === "guest");
  const returnTo = $derived(`${page.url.pathname}${page.url.search}`);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (code === null || link.isRunning) return;
    link.trigger({ payload: { code }, reactivityKeys: [LINKED_DISPLAYS_KEY] });
  }
</script>

<section class="link-tv" aria-labelledby="link-tv-title">
  <h1 id="link-tv-title">{m.display_link_title()}</h1>

  {#if guest}
    <p>{m.display_link_guest()}</p>
    <div class="link-tv__actions">
      <Button href={buildAuthPageHref("/signup", returnTo)}>{m.display_link_guest_signup()}</Button>
      <Button variant="ghost" href={buildAuthPageHref("/login", returnTo)}>
        {m.display_link_guest_login()}
      </Button>
    </div>
  {:else if outcome === "linked"}
    <Alert>{m.display_link_success()}</Alert>
    <div class="link-tv__actions">
      <Button href={DASHBOARD}>{m.display_link_dashboard()}</Button>
    </div>
  {:else}
    <p>{m.display_link_body()}</p>
    {#if outcome === "codeGone"}
      <Alert variant="error">{m.display_link_code_gone()}</Alert>
    {:else if outcome === "failed"}
      <Alert variant="error">{m.display_link_failed()}</Alert>
    {/if}
    <form class="link-tv__form" onsubmit={submit}>
      <Label for="link-tv-code">{m.display_link_code_label()}</Label>
      <Input
        id="link-tv-code"
        class="link-tv__code"
        value={typed}
        oninput={(event) => (typed = normalizePairingCode(event.currentTarget.value))}
        autocomplete="off"
        autocapitalize="characters"
        spellcheck={false}
        maxlength={6}
        placeholder="ABC234"
      />
      <div class="link-tv__actions">
        <Button type="submit" disabled={code === null || link.isRunning}>
          {m.display_link_confirm()}
        </Button>
        <Button variant="ghost" href={DASHBOARD}>{m.display_link_cancel()}</Button>
      </div>
    </form>
  {/if}
</section>

<style>
  .link-tv {
    display: grid;
    gap: var(--space-4);
    width: min(100% - 2rem, 32rem);
    margin: var(--space-10) auto;
  }

  h1 {
    margin: 0;
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    text-wrap: balance;
  }

  p {
    margin: 0;
    color: var(--color-foreground-muted);
  }

  .link-tv__form {
    display: grid;
    gap: var(--space-2);
  }

  .link-tv__form :global(.link-tv__code) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: var(--text-title-2);
    letter-spacing: 0.2em;
    text-transform: uppercase;
  }

  .link-tv__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
</style>
