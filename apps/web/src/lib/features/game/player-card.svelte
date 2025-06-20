<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import {
    Avatar,
    AvatarFallback,
    AvatarImage,
  } from "$lib/ui/components/avatar";

  const { name, status, role } = $props();
</script>

<Card.Root class="w-[50%] bg-white font-clash py-0 gap-0 min-w-[160px]">
  <Card.Header class="px-0 aspect-square h-full relative">
    <Avatar class="w-full h-full">
      <AvatarImage src="https://github.com/shadcn.png" alt={name} />
      <AvatarFallback>{name}</AvatarFallback>
    </Avatar>
    <div
      class="w-3 h-3 rounded-full text-center absolute top-2 right-2 border-2 border-black"
      class:bg-green-300={status === "connected"}
      class:bg-red-300={status === "disconnected"}
    ></div>
  </Card.Header>
  <Card.Content class="text-center pb-6">
    <div class="flex flex-col items-center gap-1 mt-4">
      <span class="text-xl font-bold">{name}</span>
      {#if role}
        <span class="text-md text-muted-foreground font-semibold">{role}</span>
      {/if}
    </div>
  </Card.Content>
</Card.Root>
