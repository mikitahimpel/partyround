<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import z from "zod";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { injectGameServiceQueryClient } from "$lib/infra/api";
  import {
    createMutation,
    createQuery,
  } from "@tanstack/svelte-query";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { authClient } from "$lib/infra/auth";

  const gameServiceQueryClient = injectGameServiceQueryClient();
  const game = createQuery(gameServiceQueryClient.game.value.queryOptions());
  const session = authClient.useSession();  
  const guessRoleMutation = createMutation(
    gameServiceQueryClient.role.guessRole.mutationOptions({
      onSuccess(data) {
        if (!data) {
          throw new Error("Failed to guess role");
        }
        goto(`/app/game/${page.params.connectionString}`)
      },
    }),
  );
  $effect(() => {
    if (!$game.isFetched || $session.isPending) {
      return;
    }
    if ($game.data?.status !== "playing") {
      goto(`/app/game/${page.params.connectionString}`);
    }
  });
  const validationSchema = z.object({
    roleGuess: z.string().min(1, "Please enter a role name"),
  });
  const form = createForm(() => ({
    defaultValues: { roleGuess: "" },
    onSubmit: async ({ value }) => {
      $guessRoleMutation.mutate({
        guess: value.roleGuess,
      });
    },
    validators: {
      onSubmit: validationSchema,
    },
  }));
</script>

<form
  class="flex flex-col items-center justify-between h-dvh py-8 px-8 max-w-md mx-auto"
  onsubmit={(e) => {
    e.preventDefault();
    e.stopPropagation();
    form.handleSubmit();
  }}
>
  <div class="flex flex-col items-center w-full">
    <h1
      class="text-5xl font-bold text-white filter drop-shadow-lg font-clash title-shadow mb-16"
    >
      Guess your role
    </h1>
    <img
      class="w-64 h-64 rounded-b-4xl"
      src="/images/thinker.png"
      alt="Guess role"
    />
    
    <div class="mt-8 w-full">
      <form.Field name="roleGuess">
        {#snippet children(field)}
          <Label class="md:w-128 ml-3 mb-1" for={field.name}>What's your role?</Label>
          <Input
            id={field.name}
            name={field.name}
            class="w-full"
            onblur={field.handleBlur}
            value={field.state.value}
            oninput={(e: Event) => {
              const target = e.target as HTMLInputElement;
              field.handleChange(target.value);
            }}
            placeholder="Enter your role name..."
          />
          {#if field.state.meta.isTouched}
            {#each field.state.meta.errors as error (error?.message)}
              <p class="text-sm text-red-500" role="alert">
                {error?.message}
              </p>
            {/each}
          {/if}
        {/snippet}
      </form.Field>
    </div>
  </div>
  <Button
    size="lg"
    variant="secondary"
    class="w-full mt-6"
    type="submit"
    disabled={!form.state.isValid || $guessRoleMutation.isPending}
  >
    {#if $guessRoleMutation.isPending}
      Guessing...
    {:else}
      Guess
    {/if}
  </Button>
</form> 