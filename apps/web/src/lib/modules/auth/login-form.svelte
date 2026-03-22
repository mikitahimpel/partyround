<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { goto } from "$app/navigation";
  import { Schema } from "effect";

  const LoginSchema = Schema.Struct({
    email: Schema.String.pipe(Schema.nonEmptyString({ message: () => "Email is required" })),
    password: Schema.String.pipe(Schema.nonEmptyString({ message: () => "Password is required" })),
  });

  let email = $state("");
  let password = $state("");
  let errors = $state<Record<string, string>>({});
  let submitting = $state(false);

  function validate() {
    const result = Schema.decodeUnknownEither(LoginSchema)({ email, password });
    if (result._tag === "Left") {
      const issues = result.left.message.split(",");
      errors = {};
      if (!email) errors.email = "Email is required";
      if (!password) errors.password = "Password is required";
      return false;
    }
    errors = {};
    return true;
  }

  async function handleSubmit() {
    if (!validate()) return;
    submitting = true;
    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.token) localStorage.setItem("token", data.token);
        goto("/app/dashboard");
      } else {
        errors.form = "Invalid email or password";
      }
    } finally {
      submitting = false;
    }
  }
</script>

<Card.Root class="mx-auto w-full max-w-md">
  <Card.Header class="text-center">
    <Card.Title>Login</Card.Title>
    <Card.Description>Enter your email below to login to your account</Card.Description>
  </Card.Header>
  <Card.Content>
    <form class="space-y-4" onsubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
      <div class="grid gap-4">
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
          {submitting ? "Signing in..." : "Login"}
        </Button>
      </div>
    </form>
    <div class="mt-6 text-center text-lg text-muted-foreground">
      Don't have an account?
      <a href="/signup" class="underline text-foreground font-bold">Sign up</a>
    </div>
  </Card.Content>
</Card.Root>
