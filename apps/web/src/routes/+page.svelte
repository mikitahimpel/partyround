<script lang="ts">
  import { api } from "$lib/infra/api";
  import { createStreamedQuery } from "$lib/infra/query";

  const players = createStreamedQuery(api.player.all, {
    initialData: [],
  });

  $players.data;
</script>

<div class="container mx-auto max-w-3xl px-4 py-2">
  <div class="grid gap-6">
    <section class="rounded-lg border p-4">
      <h2 class="mb-2 font-medium">API Status</h2>
      <div class="flex items-center gap-2">
        <div
          class={`h-2 w-2 rounded-full ${$players.data ? "bg-green-500" : "bg-red-500"}`}
        >
          <!-- {#each $players.data as player}
            <div>{player.name}</div>
          {/each} -->
          <div>{$players.data?.length}</div>
        </div>
        <span class="text-muted-foreground text-sm">
          {$players.isLoading
            ? "Checking..."
            : $players.data
              ? "Connected"
              : "Disconnected"}
        </span>
      </div>
    </section>
  </div>
</div>
