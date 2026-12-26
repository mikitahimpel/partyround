<script lang="ts">
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { Check, CircleAlert } from "@lucide/svelte";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import { Button } from "@partyround/ui/button";
  import { causeMessage, consentAtom, oauthClientAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import { scopeDescriptionsOf } from "./scope-descriptions";

  type Props = {
    clientId: string;
    scopes: ReadonlyArray<string>;
    oauthQuery: string;
  };

  let { clientId, scopes, oauthQuery }: Props = $props();

  const client = $derived(fromAtom(oauthClientAtom(clientId)));
  const info = $derived(AsyncResult.getOrElse(client.current, () => null));
  const appName = $derived(info?.client_name ?? m.oauth_consent_unnamed_app());
  const permissions = $derived(scopeDescriptionsOf(scopes));
  const consent = useAtomAction(consentAtom);
  let submitError = $state<string | null>(null);

  async function answer(accept: boolean) {
    if (consent.isRunning) return;
    submitError = null;
    const exit = await consent.trigger({ accept, oauthQuery });
    if (Exit.isFailure(exit)) {
      submitError = causeMessage(exit.cause, m.oauth_consent_error());
      return;
    }
    window.location.assign(exit.value);
  }
</script>

<AuthPanel
  title={m.oauth_consent_title({ app: appName })}
  subtitle={m.oauth_consent_subtitle({ app: appName })}
>
  {#if info?.logo_uri || info?.client_uri}
    <div class="consent__app">
      {#if info.logo_uri}
        <img class="consent__logo" src={info.logo_uri} alt="" width="40" height="40" />
      {/if}
      <div class="consent__app-text">
        <strong>{appName}</strong>
        {#if info.client_uri}<span>{info.client_uri}</span>{/if}
      </div>
    </div>
  {/if}

  <section class="consent__permissions" aria-labelledby="consent-permissions">
    <h3 id="consent-permissions">{m.oauth_consent_permissions_heading({ app: appName })}</h3>
    <ul>
      {#each permissions as permission (permission.scope)}
        <li>
          <Check aria-hidden="true" class="consent__check" />
          <span>{permission.label}</span>
        </li>
      {/each}
    </ul>
  </section>

  {#if submitError}
    <p class="consent__error" role="alert">
      <CircleAlert aria-hidden="true" />
      <span>{submitError}</span>
    </p>
  {/if}

  <div class="consent__actions">
    <Button variant="secondary" size="lg" disabled={consent.isRunning} onclick={() => answer(false)}>
      {m.oauth_consent_deny()}
    </Button>
    <Button size="lg" disabled={consent.isRunning} onclick={() => answer(true)}>
      {m.oauth_consent_allow()}
    </Button>
  </div>

  {#snippet meta()}
    <span>{m.oauth_consent_revoke_hint()}</span>
  {/snippet}
</AuthPanel>

<style>
  .consent__app {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
  }

  .consent__logo {
    width: 2.5rem;
    height: 2.5rem;
    border-radius: var(--radius-md);
    object-fit: cover;
  }

  .consent__app-text {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .consent__app-text span {
    overflow: hidden;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .consent__permissions {
    display: grid;
    gap: var(--space-2);
  }

  .consent__permissions h3 {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .consent__permissions ul {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .consent__permissions li {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    color: var(--color-foreground);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .consent__permissions :global(.consent__check) {
    flex: none;
    width: 1.125rem;
    height: 1.125rem;
    margin-top: 0.15em;
    color: var(--color-success);
  }

  .consent__error {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    color: var(--color-danger-text);
    font-size: var(--text-callout);
  }

  .consent__actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
</style>
