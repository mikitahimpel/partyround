<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import z from "zod";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { injectGameServiceQueryClient } from "$lib/infra/api";
  import { createMutation } from "@tanstack/svelte-query";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  const createRoleMutation = createMutation(
    injectGameServiceQueryClient().role.setupRoleName.mutationOptions({
      onSuccess() {
        goto(`/app/game/${page.params.connectionString}`);
      },
    }),
  );

  const validationSchema = z.object({
    roleName: z.string().min(3, "Role name must be at least 3 characters"),
  });

  const form = createForm(() => ({
    defaultValues: { roleName: "" },
    onSubmit: async ({ value }) => {
      $createRoleMutation.mutate({
        name: value.roleName,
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
      Create role
    </h1>
    <img class="w-64 h-64 rounded-b-4xl" src="/images/thinker.png" alt="Create role" />
    <div class="mt-8 w-full">
      <form.Field name="roleName">
        {#snippet children(field)}
          <Label class="md:w-128 ml-3 mb-1" for={field.name}>Role name</Label>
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
    disabled={!form.state.isValid}
  >
    Create
  </Button>
</form>
