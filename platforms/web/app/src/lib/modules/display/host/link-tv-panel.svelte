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
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { isGuest, localeHref } from "$lib/core";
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

<!-- An /app page like the others: the header's column, the title and what to do under it, and
     the step itself on a card, its buttons at the card's foot. -->
<AppPage>
  <AppPageHeader
    title={m.display_link_title()}
    subtitle={guest || outcome === "linked" ? undefined : m.display_link_body()}
  />

  {#if guest}
    <Section footer={guestSteps}>
      <p class="link-tv__text">{m.display_link_guest()}</p>
    </Section>
  {:else if outcome === "linked"}
    <Section footer={linkedSteps}>
      <p class="link-tv__text">{m.display_link_success()}</p>
    </Section>
  {:else}
    {#if outcome === "codeGone"}
      <Alert variant="error">{m.display_link_code_gone()}</Alert>
    {:else if outcome === "failed"}
      <Alert variant="error">{m.display_link_failed()}</Alert>
    {/if}
    <form id="link-tv-form" onsubmit={submit}>
      <Section footer={linkSteps}>
        <Field id="link-tv-code" label={m.display_link_code_label()}>
          {#snippet children(attributes)}
            <Input
              {...attributes}
              class="link-tv__code"
              value={typed}
              oninput={(event) => (typed = normalizePairingCode(event.currentTarget.value))}
              autocomplete="off"
              autocapitalize="characters"
              spellcheck={false}
              maxlength={6}
              placeholder="ABC234"
            />
          {/snippet}
        </Field>
      </Section>
    </form>
  {/if}
</AppPage>

{#snippet guestSteps()}
  <Button variant="secondary" href={localeHref(buildAuthPageHref("/login", returnTo))}>
    {m.display_link_guest_login()}
  </Button>
  <Button href={localeHref(buildAuthPageHref("/signup", returnTo))}>
    {m.display_link_guest_signup()}
  </Button>
{/snippet}

{#snippet linkedSteps()}
  <Button href={DASHBOARD}>{m.display_link_dashboard()}</Button>
{/snippet}

{#snippet linkSteps()}
  <Button variant="secondary" href={DASHBOARD}>{m.display_link_cancel()}</Button>
  <Button type="submit" disabled={code === null || link.isRunning}>
    {m.display_link_confirm()}
  </Button>
{/snippet}

<style>
  .link-tv__text {
    margin: 0;
  }

  /* The code is six characters the TV shows: set like the TV sets them. */
  /* Six characters: the field is as wide as about twelve of them (the code, its padding and room
     to see it whole), not the card's width. */
  form :global(.link-tv__code) {
    max-width: min(100%, 12ch);
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: var(--text-title-2);
  }
</style>
