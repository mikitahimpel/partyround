<script lang="ts">
  import { Exit } from "effect";
  import { page } from "$app/state";
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { requestPasswordResetAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import AuthField from "../auth-field.svelte";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import AuthSubmitButton from "../auth-submit-button/auth-submit-button.svelte";
  import { AuthFieldSchemas } from "../auth-validation";
  import { createFormField } from "../form-field.svelte";
  import { localizedAuthHref, resetPageUrl } from "../password-reset";

  const request = useAtomAction(requestPasswordResetAtom);
  const email = createFormField(AuthFieldSchemas.email);
  let sentTo = $state<string | null>(null);
  let failed = $state(false);

  async function handleSubmit() {
    email.reveal();
    if (email.error || request.isRunning) return;
    failed = false;
    const address = email.value.trim();
    const exit = await request.trigger({ email: address, redirectTo: resetPageUrl(page.url.origin) });
    if (Exit.isFailure(exit)) {
      failed = true;
      return;
    }
    sentTo = address;
  }
</script>

<AuthPanel title={m.auth_forgot_title()} subtitle={m.auth_forgot_subtitle()}>
  {#if sentTo}
    <p class="auth-panel__helper" role="status">{m.auth_forgot_sent({ email: sentTo })}</p>
  {:else}
    <form
      class="auth-panel__form"
      novalidate
      onsubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
    >
      <AuthField
        id="email"
        type="email"
        autocomplete="email"
        label={m.auth_login_email_label()}
        placeholder={m.auth_login_email_placeholder()}
        field={email}
        oninput={() => (failed = false)}
      />
      {#if failed}
        <p class="auth-panel__error auth-panel__error--banner" role="alert">
          <CircleAlert aria-hidden="true" />
          <span>{m.account_error()}</span>
        </p>
      {/if}
      <AuthSubmitButton disabled={request.isRunning}>
        {request.isRunning ? m.auth_forgot_sending() : m.auth_forgot_submit()}
        <ArrowRight />
      </AuthSubmitButton>
    </form>
  {/if}

  {#snippet meta()}
    <a href={localizedAuthHref("/login")}>{m.auth_forgot_back()}</a>
  {/snippet}
</AuthPanel>
