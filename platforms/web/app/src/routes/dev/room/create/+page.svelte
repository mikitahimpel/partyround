<script lang="ts">
  import { RoomCreateScreen } from "$lib/modules/room";
</script>

<svelte:head>
  <title>Room create preview</title>
</svelte:head>

<!-- The /app/room/create screen without the sign-in gate; launching needs the API. -->
<div class="preview-shell">
  <RoomCreateScreen initialName="Friday night" initialMode="quiz" />
</div>

<style>
  .preview-shell {
    min-height: 100dvh;
    background: var(--color-background);
    color: var(--color-foreground);
  }
</style>
