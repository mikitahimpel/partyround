<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import z from "zod/v4";
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { authClient, extractSessionToken } from "$lib/infra/auth";
  import { goto } from "$app/navigation";
  import { setSessionToken } from "$lib/infra/system-repository";

  const validationSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  });

  const form = createForm(() => ({
    defaultValues: { name: "", email: "", password: "" },
    onSubmit: async ({ value }) => {
      await authClient.signUp.email(
        {
          email: value.email,
          password: value.password,
          name: value.name,
        },
        {
          onSuccess: (ctx) => {
            const authToken = extractSessionToken(ctx.response);
            if (authToken) {
              setSessionToken(authToken);
            }
            goto("/app");
          },
          onError: ({ error }) => {
            console.log(error.message || "Sign up failed. Please try again.");
          },
        },
      );
    },
    validators: {
      onSubmit: validationSchema,
    },
  }));
</script>

<Card.Root class="mx-auto w-full max-w-md">
  <Card.Header>
    <Card.Title>Sign Up</Card.Title>
    <Card.Description>Create a new account to get started</Card.Description>
  </Card.Header>
  <Card.Content>
    <form
      class="space-y-6"
      onsubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <div class="grid gap-6">
        <form.Field name="name">
          {#snippet children(field)}
            <div class="grid gap-2">
              <Label class="ml-3" for={field.name}>Name</Label>
              <Input
                id={field.name}
                name={field.name}
                type="text"
                placeholder="John Doe"
                onblur={field.handleBlur}
                value={field.state.value}
                oninput={(e: Event) => {
                  const target = e.target as HTMLInputElement;
                  field.handleChange(target.value);
                }}
              />
              {#if field.state.meta.isTouched}
                {#each field.state.meta.errors as error (error?.message)}
                  <p class="text-sm text-red-500 font-clash" role="alert">
                    {error?.message}
                  </p>
                {/each}
              {/if}
            </div>
          {/snippet}
        </form.Field>
        <form.Field name="email">
          {#snippet children(field)}
            <div class="grid gap-2">
              <Label class="ml-3" for={field.name}>Email</Label>
              <Input
                id={field.name}
                name={field.name}
                type="text"
                placeholder="m@example.com"
                onblur={field.handleBlur}
                value={field.state.value}
                oninput={(e: Event) => {
                  const target = e.target as HTMLInputElement;
                  field.handleChange(target.value);
                }}
              />
              {#if field.state.meta.isTouched}
                {#each field.state.meta.errors as error (error?.message)}
                  <p class="text-sm text-red-500 font-clash" role="alert">
                    {error?.message}
                  </p>
                {/each}
              {/if}
            </div>
          {/snippet}
        </form.Field>
        <form.Field name="password">
          {#snippet children(field)}
            <div class="grid gap-2">
              <Label class="ml-3" for={field.name}>Password</Label>
              <Input
                id={field.name}
                name={field.name}
                type="password"
                onblur={field.handleBlur}
                value={field.state.value}
                oninput={(e: Event) => {
                  const target = e.target as HTMLInputElement;
                  field.handleChange(target.value);
                }}
              />
              {#if field.state.meta.isTouched}
                {#each field.state.meta.errors as error (error?.message)}
                  <p class="text-sm text-red-500 font-clash" role="alert">
                    {error?.message}
                  </p>
                {/each}
              {/if}
            </div>
          {/snippet}
        </form.Field>
        <Button variant="secondary" type="submit" class="w-full">Sign Up</Button
        >
        <Button variant="secondary" class="w-full">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            class="w-5 h-5"
          >
            <path
              d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
              fill="currentColor"
            />
          </svg>
          Sign up with Google
        </Button>
      </div>
    </form>
    <div class="mt-6 text-center text-lg font-clash text-muted-foreground">
      Already have an account?
      <a href="/login" class="underline text-foreground font-bold">
        Login
      </a>
    </div>
  </Card.Content>
</Card.Root>
