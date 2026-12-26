<script lang="ts">
  import { goto } from "$app/navigation";
  import { Exit } from "effect";
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { causeMessage, saveCredentials, signInAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { buildAuthPageHref, normalizeAuthRedirect } from "../auth-intent";
  import AuthField from "../auth-field.svelte";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import AuthSubmitButton from "../auth-submit-button/auth-submit-button.svelte";
  import { AuthFieldSchemas, LoginFormSchema, validateField } from "../auth-validation";
  import { createFormField } from "../form-field.svelte";

  type Props = {
    redirectTo?: string | null;
    title?: string;
    subtitle?: string;
  };

  let {
    redirectTo = null,
    title = m.auth_login_title(),
    subtitle = m.auth_login_subtitle(),
  }: Props = $props();

  const submitHelperId = "login-submit-helper";
  const registry = getAtomRegistry();
  const signIn = useAtomAction(signInAtom);
  const email = createFormField(AuthFieldSchemas.email);
  const password = createFormField(AuthFieldSchemas.loginPassword);
  let submitError = $state<string | null>(null);

  const signupHref = $derived(buildAuthPageHref("/signup", redirectTo));
  const draft = $derived({ email: email.value, password: password.value });
  const hasDraft = $derived(!!email.value.trim() && !!password.value);
  const isValid = $derived(validateField(LoginFormSchema, draft) === undefined);
  const canSubmit = $derived(!signIn.isRunning && hasDraft);

  async function handleSubmit() {
    email.reveal();
    password.reveal();
    if (!canSubmit || !isValid) return;
    submitError = null;
    const exit = await signIn.trigger({ email: email.value.trim(), password: password.value });
    if (Exit.isFailure(exit)) {
      submitError = causeMessage(exit.cause, m.auth_login_submit_error_default());
      return;
    }
    saveCredentials(exit.value, registry);
    await goto(normalizeAuthRedirect(redirectTo));
  }
</script>

<AuthPanel {title} {subtitle}>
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
      oninput={() => (submitError = null)}
    />
    <AuthField
      id="password"
      type="password"
      autocomplete="current-password"
      label={m.auth_login_password_label()}
      placeholder="••••••••"
      field={password}
      oninput={() => (submitError = null)}
    />

    {#if submitError}
      <p class="auth-panel__error auth-panel__error--banner" role="alert">
        <CircleAlert aria-hidden="true" />
        <span>{submitError}</span>
      </p>
    {/if}

    <p id={submitHelperId} class="auth-panel__helper">{m.auth_login_submit_helper()}</p>

    <AuthSubmitButton disabled={!canSubmit} aria-describedby={submitHelperId}>
      {signIn.isRunning ? m.auth_login_submit_loading() : m.auth_login_submit()}
      <ArrowRight />
    </AuthSubmitButton>
  </form>

  {#snippet meta()}
    <span>
      {m.auth_login_signup_prompt()}
      <a href={signupHref}>{m.auth_login_signup_cta()}</a>
    </span>
  {/snippet}
</AuthPanel>
