<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { goto } from "$app/navigation";
  import { Schema } from "effect";

  const SignupSchema = Schema.Struct({
    name: Schema.String.pipe(Schema.minLength(2, { message: () => "Name must be at least 2 characters" })),
    email: Schema.String.pipe(Schema.nonEmptyString({ message: () => "Email is required" })),
    password: Schema.String.pipe(Schema.minLength(6, { message: () => "Password must be at least 6 characters" })),
  });

  let name = $state("");
  let email = $state("");
  let password = $state("");
  let errors = $state<Record<string, string>>({});
  let submitting = $state(false);

  function validate(): boolean {
    const result = Schema.decodeUnknownEither(SignupSchema)({ name, email, password });
    if (result._tag === "Left") {
      errors = {};
      if (name.length < 2) errors.name = "Name must be at least 2 characters";
      if (!email) errors.email = "Email is required";
      if (password.length < 6) errors.password = "Password must be at least 6 characters";
      return false;
    }
    errors = {};
    return true;
  }

  async function handleSubmit() {
    if (!validate()) return;
    submitting = true;
    try {
      const response = await fetch("/api/auth/sign-up/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.token) localStorage.setItem("token", data.token);
        goto("/app/dashboard");
      } else {
        errors.form = "Sign up failed. Please try again.";
      }
    } finally {
      submitting = false;
    }
  }
</script>

<Card.Root class="mx-auto w-full max-w-md">
  <Card.Header>
    <Card.Title>Sign Up</Card.Title>
    <Card.Description>Create a new account to get started</Card.Description>
  </Card.Header>
  <Card.Content>
    <form class="space-y-4" onsubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
      <div class="grid gap-4">
        <div class="grid gap-2">
          <Label for="name">Name</Label>
          <Input id="name" type="text" placeholder="John Doe" bind:value={name} />
          {#if errors.name}
            <p class="text-sm text-red-500">{errors.name}</p>
          {/if}
        </div>
        <div class="grid gap-2">
          <Label for="email">Email</Label>
          <Input id="email" type="email" placeholder="m@example.com" bind:value={email} />
          {#if errors.email}
            <p class="text-sm text-red-500">{errors.email}</p>
          {/if}
        </div>
        <div class="grid gap-2">
          <Label for="password">Password</Label>
          <Input id="password" type="password" bind:value={password} />
          {#if errors.password}
            <p class="text-sm text-red-500">{errors.password}</p>
          {/if}
        </div>
        {#if errors.form}
          <p class="text-sm text-red-500 text-center">{errors.form}</p>
        {/if}
        <Button variant="secondary" type="submit" class="w-full" disabled={submitting}>
          {submitting ? "Creating account..." : "Sign Up"}
        </Button>
      </div>
    </form>
    <div class="mt-6 text-center text-lg text-muted-foreground">
      Already have an account?
      <a href="/login" class="underline text-foreground font-bold">Login</a>
    </div>
  </Card.Content>
</Card.Root>
