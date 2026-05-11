<script lang="ts">
  import { ArrowLeft, Sparkles } from "@lucide/svelte";
  import { page } from "$app/state";
  import { RoomCreateForm } from "$lib/modules/room";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";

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
        {m.room_create_back_to_rooms()}
      </Button>
      <span class="public-kicker">{m.room_create_kicker()}</span>
      <div class="space-y-4">
        <h1 class="app-title">{m.room_create_title()}</h1>
        <p class="app-copy">
          {m.room_create_lead()}
        </p>
      </div>
      <div class="create-room-visual" aria-hidden="true">
        <img class="create-room-visual__stack" src="/images/props/question-card-stack.png" alt="" />
        <div class="create-room-visual__label">
          <Sparkles />
          {m.room_create_host_seat_label()}
        </div>
        <div class="create-room-spec">
          <span>{m.room_create_spec_mode_label()}</span>
          <strong>{m.room_create_spec_mode_value()}</strong>
          <span>{m.room_create_spec_seats_label()}</span>
          <strong>{m.room_create_spec_seats_value()}</strong>
        </div>
      </div>
    </div>

    <div class="public-panel public-form-panel create-room-panel">
      <div class="create-room-panel__header">
        <span class="public-kicker">{m.room_create_panel_kicker()}</span>
        <div>
          <h2>{m.room_create_panel_title()}</h2>
          <p>{m.room_create_panel_subtitle()}</p>
        </div>
      </div>
      <RoomCreateForm {initialName} {initialMode} />
    </div>
  </section>
</div>
