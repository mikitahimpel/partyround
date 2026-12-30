<script lang="ts">
    import { Exit } from "effect";
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { causeMessage, localeHref, signUpAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { buildAuthPageHref, normalizeAuthRedirect } from "../auth-intent";
  import { authPageWithQuery, finishAuth } from "../oauth-authorization";
  import AuthField from "../auth-field.svelte";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import GoogleButton from "../google-button/google-button.svelte";
  import AuthSubmitButton from "../auth-submit-button/auth-submit-button.svelte";
  import { AuthFieldSchemas, SignupFormSchema, validateField } from "../auth-validation";
  import { createFormField } from "../form-field.svelte";

  type Props = {
    redirectTo?: string | null;
    oauthQuery?: string;
    title?: string;
    subtitle?: string;
  };

  let {
    redirectTo = null,
    oauthQuery,
    title = m.auth_signup_title(),
    subtitle = m.auth_signup_subtitle(),
  }: Props = $props();

  const submitHelperId = "signup-submit-helper";
  const registry = getAtomRegistry();
  const signUp = useAtomAction(signUpAtom);
  const name = createFormField(AuthFieldSchemas.hostName);
  const email = createFormField(AuthFieldSchemas.email);
  const password = createFormField(AuthFieldSchemas.signupPassword);
  let submitError = $state<string | null>(null);

  const loginHref = $derived(
    oauthQuery ? authPageWithQuery("/login", oauthQuery) : buildAuthPageHref("/login", redirectTo),
  );
  const draft = $derived({ name: name.value, email: email.value, password: password.value });
  const hasDraft = $derived(!!name.value.trim() && !!email.value.trim() && !!password.value);
  const isValid = $derived(validateField(SignupFormSchema, draft) === undefined);
  const canSubmit = $derived(!signUp.isRunning && hasDraft);

  async function handleSubmit() {
    name.reveal();
    email.reveal();
    password.reveal();
    if (!canSubmit || !isValid) return;
    submitError = null;
    const exit = await signUp.trigger({
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
      oauthQuery,
    });
    if (Exit.isFailure(exit)) {
      submitError = causeMessage(exit.cause, m.auth_signup_submit_error_default());
      return;
    }
    await finishAuth(exit.value, registry, normalizeAuthRedirect(redirectTo));
  }
</script>

<AuthPanel {title} {subtitle}>
  <GoogleButton {redirectTo} {oauthQuery} />

  <form
    class="auth-panel__form"
    novalidate
    onsubmit={(e) => {
      e.preventDefault();
      void handleSubmit();
    }}
  >
    <AuthField
      id="name"
      type="text"
      autocomplete="name"
      label={m.auth_signup_name_label()}
      placeholder={m.auth_signup_name_placeholder()}
      field={name}
      oninput={() => (submitError = null)}
    />
    <AuthField
      id="email"
      type="email"
      autocomplete="email"
      label={m.auth_signup_email_label()}
      placeholder={m.auth_signup_email_placeholder()}
      field={email}
      oninput={() => (submitError = null)}
    />
    <AuthField
      id="password"
      type="password"
      autocomplete="new-password"
      label={m.auth_signup_password_label()}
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

    <p id={submitHelperId} class="auth-panel__helper">{m.auth_signup_submit_helper()}</p>

    <AuthSubmitButton disabled={!canSubmit} aria-describedby={submitHelperId}>
      {signUp.isRunning ? m.auth_signup_submit_loading() : m.auth_signup_submit()}
      <ArrowRight />
    </AuthSubmitButton>
  </form>

  {#snippet meta()}
    <span>
      {m.auth_signup_login_prompt()}
      <a href={localeHref(loginHref)}>{m.auth_signup_login_cta()}</a>
    </span>
  {/snippet}
</AuthPanel>
