<script lang="ts">
  import { ArrowLeft, Sparkles } from "@lucide/svelte";
  import { page } from "$app/state";
  import { RoomCreateForm } from "$lib/modules/room";
  import { Button } from "$lib/ui/components/button";

  const initialName = $derived(page.url.searchParams.get("name") ?? "");
  const initialMode = $derived(
    page.url.searchParams.get("mode") === "quiz"
      ? ("quiz" as const)
      : ("who-am-i" as const),
  );
</script>

<div class="app-page">
  <section class="create-room-layout">
    <div class="create-room-copy">
      <Button href="/app/dashboard" variant="ghost" size="sm" class="w-fit">
        <ArrowLeft />
        Rooms
      </Button>
      <span class="public-kicker">New lobby</span>
      <div class="space-y-4">
        <h1 class="app-title">Shape the next room.</h1>
        <p class="app-copy">
          Pick a mode, set the seats, and open a lobby that feels ready.
        </p>
      </div>
      <div class="create-room-visual" aria-hidden="true">
        <img class="create-room-visual__stack" src="/images/props/question-card-stack.png" alt="" />
        <div class="create-room-visual__label">
          <Sparkles />
          Host seat
        </div>
        <div class="create-room-spec">
          <span>Mode</span>
          <strong>Who Am I</strong>
          <span>Seats</span>
          <strong>8</strong>
        </div>
      </div>
    </div>

    <div class="public-panel public-form-panel create-room-panel">
      <div class="create-room-panel__header">
        <span class="public-kicker">Setup</span>
        <div>
          <h2>Room setup</h2>
          <p>Name the room, choose a mode, and set the table.</p>
        </div>
      </div>
      <RoomCreateForm {initialName} {initialMode} />
    </div>
  </section>
</div>
