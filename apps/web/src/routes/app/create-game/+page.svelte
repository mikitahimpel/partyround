<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import z from "zod";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { injectCommonServiceQueryClient } from "$lib/infra/api";
  import { createMutation } from "@tanstack/svelte-query";
  import { goto } from "$app/navigation";

  const createGameMutation = createMutation(
    injectCommonServiceQueryClient().gameSession.create.mutationOptions({
      onSuccess(data) {
        goto("/app/game")
      }
    }),
  );

  const validationSchema = z.object({
    gameName: z.string().min(3, "Game name must be at least 3 characters"),
  });

  const form = createForm(() => ({
    defaultValues: { gameName: "" },
    onSubmit: async ({ value }) => {
      $createGameMutation.mutate({
        name: value.gameName,
      });
    },
    validators: {
      onSubmit: validationSchema,
    },
  }));
</script>

<form
  class="flex flex-col items-center justify-between h-dvh py-8 px-8"
  onsubmit={(e) => {
    e.preventDefault();
    e.stopPropagation();
    form.handleSubmit();
  }}
>
  <div class="flex flex-col items-center">
    <h1
      class="text-5xl font-bold text-white filter drop-shadow-lg md:text-6xl font-clash title-shadow mb-16"
    >
      Create game
    </h1>
    <img class="w-64 h-64" src="/images/game-room.png" alt="Create game" />
    <div class="mt-8">
      <form.Field name="gameName">
        {#snippet children(field)}
          <Label
            class="font-medium text-xl font-clash md:w-128 text-white filter filter drop-shadow-lg font-bold ml-3  title-shadow"
            for={field.name}>Game name</Label
          >
          <Input
            id={field.name}
            name={field.name}
            class="w-full h-16 text-2xl font-bold rounded-2xl hover:scale-105 active:scale-95 outline-none transition-transform font-clash border-2 border-black"
            onblur={field.handleBlur}
            value={field.state.value}
            oninput={(e: Event) => {
              const target = e.target as HTMLInputElement;
              field.handleChange(target.value);
            }}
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
    class="w-full h-16 text-2xl font-bold rounded-2xl hover:scale-105 active:scale-95 transition-transform font-clash border-2 border-black mt-6"
    type="submit"
    disabled={!form.state.isValid}
  >
    Create
  </Button>
</form>
