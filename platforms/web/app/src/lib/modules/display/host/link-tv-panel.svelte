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
  import { Prop } from "$lib/components/prop";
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
    <!-- The TV beside the step on a wide screen; the code and its two buttons on one row, as
         wide as they need, not spread over the card. -->
    <form id="link-tv-form" onsubmit={submit}>
      <Section>
        <div class="link-tv__card">
          <span class="link-tv__picture"><Prop name="phone-tv" size="md" /></span>
          <div class="link-tv__step">
            <div class="link-tv__field">
              <Field id="link-tv-code" label={m.display_link_code_label()}>
                {#snippet children(attributes)}
                  <Input
                    {...attributes}
                    class="link-tv__code"
                    value={typed}
                    oninput={(event) =>
                      (typed = normalizePairingCode(event.currentTarget.value))}
                    autocomplete="off"
                    autocapitalize="characters"
                    spellcheck={false}
                    maxlength={6}
                    size={6}
                    placeholder="ABC234"
                  />
                {/snippet}
              </Field>
            </div>
            <div class="link-tv__buttons">{@render linkSteps()}</div>
          </div>
        </div>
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
  <Button type="submit" disabled={code === null || link.isRunning}>
    {m.display_link_confirm()}
  </Button>
  <Button variant="secondary" href={DASHBOARD}>{m.display_link_cancel()}</Button>
{/snippet}

<style>
  .link-tv__text {
    margin: 0;
  }

  /* The code is six characters the TV shows: set like the TV sets them. */
  /* Six characters: the field is as wide as about twelve of them (the code, its padding and room
     to see it whole), not the card's width. */
  .link-tv__card {
    display: flex;
    gap: var(--space-5);
    align-items: center;
  }

  .link-tv__picture {
    display: none;
  }

  /* The field and its buttons share one row on a wide screen, the buttons on the field's line;
     on a phone the buttons take a row of their own under it. */
  .link-tv__step {
    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .link-tv__buttons {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  @media (min-width: 640px) {
    /* The card is as wide as the picture, the field and its buttons: nothing on its right. */
    #link-tv-form {
      justify-self: start;
      max-width: 100%;
    }

    .link-tv__picture {
      display: block;
    }

    .link-tv__step {
      display: flex;
      flex: 0 1 auto;
      align-items: flex-end;
    }

    /* Six characters at the field's size, with its padding: the field is no wider. */
    .link-tv__field {
      flex: 0 1 auto;
      max-width: min(100%, 11rem);
    }

    .link-tv__buttons {
      display: flex;
    }
  }

  form :global(.link-tv__code) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: var(--text-title-2);
  }
</style>
