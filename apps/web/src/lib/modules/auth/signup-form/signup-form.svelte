<script lang="ts">
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { createForm } from "@tanstack/svelte-form";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getSessionStore, getApiClient } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { signup } from "../auth-service";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import {
    AuthFieldSchemas,
    SignupFormSchema,
    decodeForm,
    getValidationMessage,
    validateField,
  } from "../auth-validation";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  let submitError: string | null = null;

  function getSubmitErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) return error.message;
    return m.auth_signup_submit_error_default();
  }

  const form = createForm(() => ({
    defaultValues: { name: "", email: "", password: "" },
    onSubmit: async ({ value }) => {
      submitError = null;
      try {
        const signupValue = decodeForm(SignupFormSchema, value);
        await signup(
          apiClient,
          sessionStore,
          signupValue.name,
          signupValue.email,
          signupValue.password,
        );
      } catch (error) {
        submitError = getSubmitErrorMessage(error);
        throw error;
      }
    },
  }));
</script>

<AuthPanel title={m.auth_signup_title()} subtitle={m.auth_signup_subtitle()}>
  <form
    class="auth-panel__form"
    novalidate
    onsubmit={(e) => {
      e.preventDefault();
      void form.handleSubmit().catch(() => undefined);
    }}
  >
    <form.Field
      name="name"
      validators={{
        onChange: ({ value }) => validateField(AuthFieldSchemas.hostName, value),
        onBlur: ({ value }) => validateField(AuthFieldSchemas.hostName, value),
        onSubmit: ({ value }) => validateField(AuthFieldSchemas.hostName, value),
      }}
    >
      {#snippet children(field)}
        <div class="auth-panel__field">
          <Label for={field.name}>{m.auth_signup_name_label()}</Label>
          <Input
            id={field.name}
            type="text"
            autocomplete="name"
            placeholder={m.auth_signup_name_placeholder()}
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
      name="email"
      validators={{
        onChange: ({ value }) => validateField(AuthFieldSchemas.email, value),
        onBlur: ({ value }) => validateField(AuthFieldSchemas.email, value),
        onSubmit: ({ value }) => validateField(AuthFieldSchemas.email, value),
      }}
    >
      {#snippet children(field)}
        <div class="auth-panel__field">
          <Label for={field.name}>{m.auth_signup_email_label()}</Label>
          <Input
            id={field.name}
            type="email"
            autocomplete="email"
            placeholder={m.auth_signup_email_placeholder()}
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
        onChange: ({ value }) => validateField(AuthFieldSchemas.signupPassword, value),
        onBlur: ({ value }) => validateField(AuthFieldSchemas.signupPassword, value),
        onSubmit: ({ value }) => validateField(AuthFieldSchemas.signupPassword, value),
      }}
    >
      {#snippet children(field)}
        <div class="auth-panel__field">
          <Label for={field.name}>{m.auth_signup_password_label()}</Label>
          <Input
            id={field.name}
            type="password"
            autocomplete="new-password"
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
          class="signup-form__submit"
          disabled={!state.canSubmit || state.isSubmitting}
        >
          {state.isSubmitting ? m.auth_signup_submit_loading() : m.auth_signup_submit()}
          <ArrowRight />
        </Button>
      {/snippet}
    </form.Subscribe>
  </form>

  {#snippet meta()}
    <span>
      {m.auth_signup_login_prompt()}
      <a href="/login">{m.auth_signup_login_cta()}</a>
    </span>
  {/snippet}
</AuthPanel>

<style>
  :global(.signup-form__submit) {
    width: 100%;
    background: #0a0a0c !important;
    color: #fff !important;
    font-weight: 700;
    box-shadow: 0 4px 12px rgba(10, 10, 12, 0.18) !important;
  }

  :global(.signup-form__submit:hover:not(:disabled)) {
    background: #1a1a1f !important;
  }

  :global(.signup-form__submit:active:not(:disabled)) {
    background: #000000 !important;
  }

  :global(.signup-form__submit:focus-visible) {
    outline: 2px solid rgba(255, 255, 255, 0.85) !important;
    outline-offset: 2px !important;
    box-shadow: 0 4px 12px rgba(10, 10, 12, 0.18) !important;
  }
</style>
