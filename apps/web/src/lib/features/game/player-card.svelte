<script lang="ts">
  import type { Player } from "./types";
  import * as Card from "$lib/ui/components/card";
  import * as Avatar from "$lib/ui/components/avatar";

  export let player: Player;
  export let rolename: string | undefined = undefined;
</script>

<Card.Root class="w-[250px]">
  <Card.Content class="p-6">
    <div class="flex flex-col items-center gap-4">
      <Avatar.Root class="w-24 h-24">
        <Avatar.Image
          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${player.userId}`}
          alt={player.userId}
        />
        <Avatar.Fallback
          >{player.userId.slice(0, 2).toUpperCase()}</Avatar.Fallback
        >
      </Avatar.Root>
      <div class="w-full">
        <div
          class="text-sm px-3 py-1 rounded-full text-center"
          class:bg-green-100={player.status === "connected"}
          class:text-green-700={player.status === "connected"}
          class:bg-red-100={player.status === "disconnected"}
          class:text-red-700={player.status === "disconnected"}
        >
          {player.status === "connected" ? "Online" : "Offline"}
        </div>
      </div>
    </div>
    <div class="flex flex-col items-center gap-1">
      <span class="text-lg font-semibold">{player.userId}</span>
      {#if rolename}
        <span class="text-sm text-muted-foreground">{rolename}</span>
      {/if}
    </div>
  </Card.Content>
</Card.Root>
