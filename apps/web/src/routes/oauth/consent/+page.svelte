<script lang="ts">
  import { page } from "$app/state";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { AuthHero, ConsentPanel, signedOAuthQuery } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";

  // better-auth sends the signed authorization request here: the client and the scopes it asks
  // for are read from it, and the whole query goes back with the answer.
  const oauthQuery = $derived(signedOAuthQuery(page.url));
  const clientId = $derived(page.url.searchParams.get("client_id") ?? "");
  const scopes = $derived((page.url.searchParams.get("scope") ?? "").split(" ").filter(Boolean));
</script>

<Seo
  title={m.oauth_consent_seo_title()}
  description={m.oauth_consent_seo_description()}
  path="/oauth/consent"
  noindex
/>

<PublicStage variant="auth">
  <AuthHero
    kicker={m.oauth_consent_kicker()}
    title={m.oauth_consent_hero_title()}
    subtitle={m.oauth_consent_hero_subtitle()}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      {#if oauthQuery && clientId}
        <ConsentPanel {clientId} {scopes} {oauthQuery} />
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
