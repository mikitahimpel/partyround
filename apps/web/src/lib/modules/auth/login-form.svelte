<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import { Schema } from "effect";
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { goto } from "$app/navigation";
  import { getSessionStore } from "$lib/core";

  const sessionStore = getSessionStore();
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
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
      if (response.ok) {
        const data: { token?: string } = await response.json();
        if (data.token) sessionStore.setToken(data.token);
        goto("/app/dashboard");
      }
    },
  }));
</script>

<Card.Root class="mx-auto w-full max-w-md">
  <Card.Header class="text-center">
    <Card.Title>Login</Card.Title>
    <Card.Description>Enter your email below to login to your account</Card.Description>
  </Card.Header>
  <Card.Content>
    <form
      class="space-y-4"
      onsubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <div class="grid gap-4">
        <form.Field name="email">
          {#snippet children(field)}
            <div class="grid gap-2">
              <Label for={field.name}>Email</Label>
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
        <Button variant="secondary" type="submit" class="w-full">Login</Button>
      </div>
    </form>
    <div class="mt-6 text-center text-lg text-muted-foreground">
      Don't have an account?
      <a href="/signup" class="underline text-foreground font-bold">Sign up</a>
    </div>
  </Card.Content>
</Card.Root>
