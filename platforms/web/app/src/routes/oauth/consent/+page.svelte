<script lang="ts">
  import { AsyncResult } from "effect/reactivity";
  import { page } from "$app/state";
  import { fromAtom } from "@partyround/atom-svelte";
  import { oauthClientAtom } from "$lib/core";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { AuthHero, ConsentPanel, signedOAuthQuery } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";

  // better-auth sends the signed authorization request here: the client and the scopes it asks
  // for are read from it, and the whole query goes back with the answer.
  const oauthQuery = $derived(signedOAuthQuery(page.url));
  const clientId = $derived(page.url.searchParams.get("client_id") ?? "");
  const scopes = $derived((page.url.searchParams.get("scope") ?? "").split(" ").filter(Boolean));
  const client = $derived(fromAtom(oauthClientAtom(clientId)));
  const info = $derived(AsyncResult.getOrElse(client.current, () => null));
  const appName = $derived(info?.client_name ?? m.oauth_consent_unnamed_app());
</script>

<Seo
  title={m.oauth_consent_seo_title()}
  description={m.oauth_consent_seo_description()}
  path="/oauth/consent"
  noindex
/>

<PublicStage variant="auth" header="minimal">
  <AuthHero
    kicker={m.oauth_consent_kicker()}
    title={m.oauth_consent_title({ app: appName })}
    subtitle={m.oauth_consent_subtitle({ app: appName })}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      {#if oauthQuery && clientId}
        <ConsentPanel {appName} {info} {scopes} {oauthQuery} />
      {:else}
        <p class="consent-missing" role="alert">{m.oauth_consent_missing_request()}</p>
      {/if}
    {/snippet}
  </AuthHero>
</PublicStage>

<style>
  .consent-missing {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
  }
</style>
