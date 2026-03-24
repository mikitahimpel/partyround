<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import { Button } from "$lib/ui/components/button";
  import { Gamepad2 } from "@lucide/svelte";
</script>

<Card.Root>
  <Card.Content class="py-12 flex flex-col items-center gap-4">
    <div class="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
      <Gamepad2 class="w-8 h-8 text-white/30" />
    </div>
    <div class="text-center space-y-1">
      <p class="text-lg font-medium text-white/80">No rooms yet</p>
      <p class="text-sm text-white/40">Create a room to start playing with friends!</p>
    </div>
    <Button href="/app/room/create">Create Your First Room</Button>
  </Card.Content>
</Card.Root>
