<script lang="ts">
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { createForm } from "@tanstack/svelte-form";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getSessionStore, getApiClient } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { login } from "../auth-service";
  import {
    AuthFieldSchemas,
    LoginFormSchema,
    decodeForm,
    getValidationMessage,
    validateField,
  } from "../auth-validation";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  let submitError: string | null = null;

  function getSubmitErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) return error.message;
    return m.auth_login_submit_error_default();
  }

  const form = createForm(() => ({
    defaultValues: { email: "", password: "" },
    onSubmit: async ({ value }) => {
      submitError = null;
      try {
        const loginValue = decodeForm(LoginFormSchema, value);
        await login(apiClient, sessionStore, loginValue.email, loginValue.password);
      } catch (error) {
        submitError = getSubmitErrorMessage(error);
        throw error;
      }
    },
  }));
</script>

<section class="auth-panel">
  <header class="auth-panel__head">
    <h1 class="auth-panel__title">{m.auth_login_title()}</h1>
    <p class="auth-panel__copy">
      {m.auth_login_subtitle()}
    </p>
  </header>

  <form
    class="auth-panel__form"
    novalidate
    onsubmit={(e) => {
      e.preventDefault();
      void form.handleSubmit().catch(() => undefined);
    }}
  >
    <form.Field
      name="email"
      validators={{
        onChange: ({ value }) => validateField(AuthFieldSchemas.email, value),
        onBlur: ({ value }) => validateField(AuthFieldSchemas.email, value),
        onSubmit: ({ value }) => validateField(AuthFieldSchemas.email, value),
      }}
    >
      {#snippet children(field)}
        <div class="auth-panel__field">
          <Label for={field.name}>{m.auth_login_email_label()}</Label>
          <Input
            id={field.name}
            type="email"
            placeholder={m.auth_login_email_placeholder()}
            value={field.state.value}
            aria-invalid={field.state.meta.errors.length > 0}
            aria-describedby={field.state.meta.errors.length > 0
              ? `${field.name}-error`
              : undefined}
            onblur={field.handleBlur}
            oninput={(e: Event) => {
              submitError = null;
              field.handleChange((e.target as HTMLInputElement).value);
            }}
          />
          {#if field.state.meta.errors.length > 0}
            <p id={`${field.name}-error`} class="auth-panel__error">
              {getValidationMessage(field.state.meta.errors[0])}
            </p>
          {/if}
        </div>
      {/snippet}
    </form.Field>

    <form.Field
      name="password"
      validators={{
        onChange: ({ value }) => validateField(AuthFieldSchemas.loginPassword, value),
        onBlur: ({ value }) => validateField(AuthFieldSchemas.loginPassword, value),
        onSubmit: ({ value }) => validateField(AuthFieldSchemas.loginPassword, value),
      }}
    >
      {#snippet children(field)}
        <div class="auth-panel__field">
          <Label for={field.name}>{m.auth_login_password_label()}</Label>
          <Input
            id={field.name}
            type="password"
            placeholder="••••••••"
            value={field.state.value}
            aria-invalid={field.state.meta.errors.length > 0}
            aria-describedby={field.state.meta.errors.length > 0
              ? `${field.name}-error`
              : undefined}
            onblur={field.handleBlur}
            oninput={(e: Event) => {
              submitError = null;
              field.handleChange((e.target as HTMLInputElement).value);
            }}
          />
          {#if field.state.meta.errors.length > 0}
            <p id={`${field.name}-error`} class="auth-panel__error">
              {getValidationMessage(field.state.meta.errors[0])}
            </p>
          {/if}
        </div>
      {/snippet}
    </form.Field>

    {#if submitError}
      <p class="auth-panel__error auth-panel__error--banner" role="alert">
        <CircleAlert aria-hidden="true" />
        <span>{submitError}</span>
      </p>
    {/if}

    <form.Subscribe
      selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
    >
      {#snippet children(state)}
        <Button
          type="submit"
          size="lg"
          class="login-form__submit"
          disabled={!state.canSubmit || state.isSubmitting}
        >
          {state.isSubmitting ? m.auth_login_submit_loading() : m.auth_login_submit()}
          <ArrowRight />
        </Button>
      {/snippet}
    </form.Subscribe>
  </form>

  <div class="auth-panel__meta">
    <span>
      {m.auth_login_signup_prompt()}
      <a href="/signup">{m.auth_login_signup_cta()}</a>
    </span>
    <a href="/signup">{m.auth_login_forgot_password()}</a>
  </div>
</section>

<style>
  :global(.login-form__submit) {
    width: 100%;
    background: #0a0a0c !important;
    color: #fff !important;
    font-weight: 700;
    box-shadow: 0 4px 12px rgba(10, 10, 12, 0.18) !important;
  }

  :global(.login-form__submit:hover:not(:disabled)) {
    background: #1a1a1f !important;
  }

  :global(.login-form__submit:active:not(:disabled)) {
    background: #000000 !important;
  }

  :global(.login-form__submit:focus-visible) {
    outline: 2px solid rgba(255, 255, 255, 0.2) !important;
    outline-offset: 2px !important;
    box-shadow: 0 4px 12px rgba(10, 10, 12, 0.18) !important;
  }
</style>
