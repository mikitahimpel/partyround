<script lang="ts">
  import { page } from "$app/state";
  import { GuestJoinForm } from "$lib/modules/auth";

  const roomCode = page.params.roomCode ?? "";
</script>

<div class="min-h-screen flex items-center justify-center p-4">
  <div class="max-w-md w-full space-y-8 text-center">
    <h1 class="text-4xl font-bold text-white">Join Room</h1>
    <p class="text-white/60">Room code: <strong>{roomCode}</strong></p>

    <GuestJoinForm {roomCode} />

    <p class="text-sm text-white/40">
      No account needed. <a href="/signup" class="underline">Create one</a> to save your history.
    </p>
  </div>
</div>
