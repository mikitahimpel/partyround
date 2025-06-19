<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import * as Avatar from "$lib/ui/components/avatar";

  const { name, status, role } = $props();

  $effect(() => {
    console.log("name", name);
  })
</script>

<Card.Root class="w-[250px]">
  <Card.Content class="p-6">
    <div class="flex flex-col items-center gap-4">
      <Avatar.Root class="w-24 h-24">
        <Avatar.Image
          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`}
          alt={name}
        />
        <Avatar.Fallback>{name}</Avatar.Fallback>
      </Avatar.Root>
      <div class="w-full">
        <div
          class="text-sm px-3 py-1 rounded-full text-center"
          class:bg-green-100={status === "connected"}
          class:text-green-700={status === "connected"}
          class:bg-red-100={status === "disconnected"}
          class:text-red-700={status === "disconnected"}
        >
          {status === "connected" ? "Online" : "Offline"}
        </div>
      </div>
    </div>
    <div class="flex flex-col items-center gap-1">
      <span class="text-lg font-semibold">{name}</span>
      {#if role}
        <span class="text-sm text-muted-foreground">{role}</span>
      {/if}
    </div>
  </Card.Content>
</Card.Root>
