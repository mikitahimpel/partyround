<script lang="ts">
  import { page } from "$app/state";
  import { CircleAlert } from "@lucide/svelte";
  import * as m from "$lib/paraglide/messages";
  import { FORGOT_PASSWORD_PATH, localizedAuthHref } from "../password-reset";
</script>

<!-- Google came back with an address that already has a password account whose address is not
     confirmed. Linking it then would let whoever set that password into the Google user's
     account, so the user proves the account is theirs first: with the password, or by email. -->
<div class="existing" role="alert">
  <p class="existing__lead">
    <CircleAlert aria-hidden="true" />
    <span>{m.auth_google_existing_account()}</span>
  </p>
  <ul class="existing__steps">
    <li>{m.auth_google_existing_password()}</li>
    {#if page.data?.accountEmail}
      <li>
        {m.auth_google_existing_reset()}
        <a href={localizedAuthHref(FORGOT_PASSWORD_PATH)}>{m.auth_google_existing_reset_cta()}</a>
      </li>
    {/if}
  </ul>
</div>

<style>
  .existing {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-3);
    background: var(--color-danger-soft);
    border-radius: var(--card-nested-radius);
  }

  .existing__lead {
    display: flex;
    gap: var(--space-2);
    margin: 0;
    color: var(--color-danger-text);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
  }

  .existing__lead :global(svg) {
    flex: none;
    width: var(--space-4);
    height: var(--space-4);
    margin-top: var(--space-0_5);
  }

  .existing__steps {
    display: grid;
    gap: var(--space-1_5);
    margin: 0;
    padding-left: var(--space-6);
    color: var(--color-foreground);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .existing__steps a {
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
    text-decoration: underline;
  }
</style>
