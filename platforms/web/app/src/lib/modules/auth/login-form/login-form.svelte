<script lang="ts">
  import { untrack } from "svelte";
  import { Exit } from "effect";
  import { page } from "$app/state";
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { causeMessage, localeHref, signInAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { buildAuthPageHref, normalizeAuthRedirect } from "../auth-intent";
  import { authPageWithQuery, finishAuth } from "../oauth-authorization";
  import AuthField from "../auth-field.svelte";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import GoogleButton from "../google-button/google-button.svelte";
  import { googleFailureOf } from "../google-button/google-return";
  import ExistingAccountNotice from "../google-button/existing-account-notice.svelte";
  import { FORGOT_PASSWORD_PATH, localizedAuthHref } from "../password-reset";
  import AuthSubmitButton from "../auth-submit-button/auth-submit-button.svelte";
  import { AuthFieldSchemas, LoginFormSchema, validateField } from "../auth-validation";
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
    title = m.auth_login_title(),
    subtitle = m.auth_login_subtitle(),
  }: Props = $props();

  const submitHelperId = "login-submit-helper";
  const registry = getAtomRegistry();
  const signIn = useAtomAction(signInAtom);
  const email = createFormField(AuthFieldSchemas.email);
  const password = createFormField(AuthFieldSchemas.loginPassword);
  // Google sends a sign-in it could not finish back here with `?error=google`.
  const googleFailure = untrack(() =>
    page.url ? googleFailureOf(page.url.searchParams) : null,
  );
  // The existing-account case has a notice of its own, with the ways forward.
  let existingAccount = $state(googleFailure === "existing-account");
  let submitError = $state<string | null>(
    googleFailure === "failed" ? m.auth_google_error() : null,
  );

  const signupHref = $derived(
    oauthQuery ? authPageWithQuery("/signup", oauthQuery) : buildAuthPageHref("/signup", redirectTo),
  );
  const draft = $derived({ email: email.value, password: password.value });
  const hasDraft = $derived(!!email.value.trim() && !!password.value);
  const isValid = $derived(validateField(LoginFormSchema, draft) === undefined);
  const canSubmit = $derived(!signIn.isRunning && hasDraft);

  async function handleSubmit() {
    email.reveal();
    password.reveal();
    if (!canSubmit || !isValid) return;
    submitError = null;
    existingAccount = false;
    const exit = await signIn.trigger({
      email: email.value.trim(),
      password: password.value,
      oauthQuery,
    });
    if (Exit.isFailure(exit)) {
      submitError = causeMessage(exit.cause, m.auth_login_submit_error_default());
      return;
    }
    await finishAuth(exit.value, registry, normalizeAuthRedirect(redirectTo));
  }
</script>

<AuthPanel {title} {subtitle}>
  {#if existingAccount}
    <ExistingAccountNotice />
  {/if}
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
    {#if page.data?.accountEmail}
      <a class="login-form__forgot" href={localizedAuthHref(FORGOT_PASSWORD_PATH)}>{m.auth_forgot_link()}</a>
    {/if}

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
      <a href={localeHref(signupHref)}>{m.auth_login_signup_cta()}</a>
    </span>
  {/snippet}
</AuthPanel>

<style>
  .login-form__forgot {
    align-self: flex-start;
    margin-top: calc(var(--space-2) * -1);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    text-decoration: underline;
  }
</style>
