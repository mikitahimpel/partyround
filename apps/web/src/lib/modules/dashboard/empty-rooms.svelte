<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Gamepad2 } from "@lucide/svelte";
</script>

<div class="empty-room-state">
  <div class="empty-room-state__icon">
    <Gamepad2 />
  </div>
  <div class="space-y-1 text-center">
    <p>No rooms yet</p>
    <span>Open the first lobby and invite friends in.</span>
  </div>
  <Button href="/app/room/create">Create Your First Room</Button>
</div>
