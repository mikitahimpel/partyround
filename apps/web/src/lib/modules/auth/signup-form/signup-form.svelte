<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getSessionStore, getApiClient } from "$lib/core";
  import { signup } from "../auth-service";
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
    return "We couldn't create your host pass. Check your details and try again.";
  }

  const form = createForm(() => ({
    defaultValues: { name: "", email: "", password: "" },
    onSubmit: async ({ value }) => {
      submitError = null;
      try {
        const signupValue = decodeForm(SignupFormSchema, value);
        await signup(apiClient, sessionStore, signupValue.name, signupValue.email, signupValue.password);
      } catch (error) {
        submitError = getSubmitErrorMessage(error);
        throw error;
      }
    },
  }));
</script>

<Card.Root class="auth-form-card mx-auto w-full max-w-md">
  <Card.Header>
    <Card.Title>Create host pass</Card.Title>
    <Card.Description>Save your rooms and start the first lobby faster.</Card.Description>
  </Card.Header>
  <Card.Content>
    <form
      class="space-y-5"
      novalidate
      onsubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit().catch(() => undefined);
      }}
    >
      <div class="grid gap-4">
        <form.Field
          name="name"
          validators={{
            onChange: ({ value }) => validateField(AuthFieldSchemas.hostName, value),
            onBlur: ({ value }) => validateField(AuthFieldSchemas.hostName, value),
            onSubmit: ({ value }) => validateField(AuthFieldSchemas.hostName, value),
          }}
        >
          {#snippet children(field)}
            <div class="grid gap-2">
              <Label for={field.name}>Host name</Label>
              <Input
                id={field.name}
                type="text"
                placeholder="Your name"
                value={field.state.value}
                aria-invalid={field.state.meta.errors.length > 0}
                aria-describedby={field.state.meta.errors.length > 0 ? `${field.name}-error` : undefined}
                onblur={field.handleBlur}
                oninput={(e: Event) => {
                  submitError = null;
                  field.handleChange((e.target as HTMLInputElement).value);
                }}
              />
              {#if field.state.meta.errors.length > 0}
                <p id={`${field.name}-error`} class="text-sm font-medium text-red-600">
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
            <div class="grid gap-2">
              <Label for={field.name}>Host email</Label>
              <Input
                id={field.name}
                type="email"
                placeholder="m@example.com"
                value={field.state.value}
                aria-invalid={field.state.meta.errors.length > 0}
                aria-describedby={field.state.meta.errors.length > 0 ? `${field.name}-error` : undefined}
                onblur={field.handleBlur}
                oninput={(e: Event) => {
                  submitError = null;
                  field.handleChange((e.target as HTMLInputElement).value);
                }}
              />
              {#if field.state.meta.errors.length > 0}
                <p id={`${field.name}-error`} class="text-sm font-medium text-red-600">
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
            <div class="grid gap-2">
              <Label for={field.name}>Password</Label>
              <Input
                id={field.name}
                type="password"
                value={field.state.value}
                aria-invalid={field.state.meta.errors.length > 0}
                aria-describedby={field.state.meta.errors.length > 0 ? `${field.name}-error` : undefined}
                onblur={field.handleBlur}
                oninput={(e: Event) => {
                  submitError = null;
                  field.handleChange((e.target as HTMLInputElement).value);
                }}
              />
              {#if field.state.meta.errors.length > 0}
                <p id={`${field.name}-error`} class="text-sm font-medium text-red-600">
                  {getValidationMessage(field.state.meta.errors[0])}
                </p>
              {/if}
            </div>
          {/snippet}
        </form.Field>
        {#if submitError}
          <p class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700" role="alert">
            {submitError}
          </p>
        {/if}
        <form.Subscribe selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}>
          {#snippet children(state)}
            <Button type="submit" class="w-full" size="lg" disabled={!state.canSubmit || state.isSubmitting}>
              {state.isSubmitting ? "Creating..." : "Create host pass"}
            </Button>
          {/snippet}
        </form.Subscribe>
      </div>
    </form>
    <div class="mt-6 text-center text-sm text-neutral-500">
      Already have an account?
      <a href="/login" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">Sign in</a>
    </div>
  </Card.Content>
</Card.Root>
