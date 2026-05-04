<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import { Schema } from "effect";
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getSessionStore, getApiClient } from "$lib/core";
  import { login } from "../auth-service";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();
  const LoginSchema = Schema.Struct({
    email: Schema.String.pipe(Schema.nonEmptyString({ message: () => "Email is required" })),
    password: Schema.String.pipe(Schema.nonEmptyString({ message: () => "Password is required" })),
  });

  const form = createForm(() => ({
    defaultValues: { email: "", password: "" },
    validators: {
      onSubmit: ({ value }: { value: { email: string; password: string } }) => {
        const result = Schema.decodeUnknownEither(LoginSchema)(value);
        if (result._tag === "Left") {
          return "Validation failed";
        }
        return undefined;
      },
    },
    onSubmit: async ({ value }) => {
      await login(apiClient, sessionStore, value.email, value.password);
    },
  }));
</script>

<Card.Root class="auth-form-card mx-auto w-full max-w-md">
  <Card.Header>
    <Card.Title>Host pass</Card.Title>
    <Card.Description>Use your host email to reopen saved lobbies.</Card.Description>
  </Card.Header>
  <Card.Content>
    <form
      class="space-y-5"
      onsubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <div class="grid gap-4">
        <form.Field name="email">
          {#snippet children(field)}
            <div class="grid gap-2">
              <Label for={field.name}>Host email</Label>
              <Input
                id={field.name}
                type="email"
                placeholder="m@example.com"
                value={field.state.value}
                onblur={field.handleBlur}
                oninput={(e: Event) => field.handleChange((e.target as HTMLInputElement).value)}
              />
              {#each field.state.meta.errors as error}
                <p class="text-sm text-red-500">{error}</p>
              {/each}
            </div>
          {/snippet}
        </form.Field>
        <form.Field name="password">
          {#snippet children(field)}
            <div class="grid gap-2">
              <Label for={field.name}>Password</Label>
              <Input
                id={field.name}
                type="password"
                value={field.state.value}
                onblur={field.handleBlur}
                oninput={(e: Event) => field.handleChange((e.target as HTMLInputElement).value)}
              />
              {#each field.state.meta.errors as error}
                <p class="text-sm text-red-500">{error}</p>
              {/each}
            </div>
          {/snippet}
        </form.Field>
        <Button type="submit" class="w-full" size="lg">Reopen lobby</Button>
      </div>
    </form>
    <div class="mt-6 text-center text-sm text-neutral-500">
      Don't have an account?
      <a href="/signup" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">Sign up</a>
    </div>
  </Card.Content>
</Card.Root>
