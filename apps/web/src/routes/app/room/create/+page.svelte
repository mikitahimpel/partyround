<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { createRoomAtom, ROOMS_KEY } from "@partyround/client-session";
  import { ArrowLeft, ArrowRight } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Alert } from "@partyround/ui/alert";
  import { RoomCreateForm } from "$lib/modules/room";
  import { GameModeId, type QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  const DEFAULT_SEATS = 8;
  const initialName = $derived(page.url.searchParams.get("name") ?? "");
  const DEFAULT_MODE: GameModeId = "who-am-i";
  const initialMode = $derived(modeFromQuery(page.url.searchParams.get("mode")));

  function modeFromQuery(value: string | null): GameModeId {
    return GameModeId.literals.find((mode) => mode === value) ?? DEFAULT_MODE;
  }

  let name = $state(untrack(() => initialName));
  let mode = $state<GameModeId>(untrack(() => initialMode));
  let maxPlayers = $state(DEFAULT_SEATS);
  let teamMode = $state<QuizTeamMode>("ffa");

  const createRoom = useAtomAction(createRoomAtom);

  const MODE_LABELS: Readonly<Record<GameModeId, () => string>> = {
    "who-am-i": m.room_layout_mode_whoami,
    quiz: m.room_layout_mode_quiz,
    signal: m.room_layout_mode_signal,
  };
  const modeLabel = $derived(MODE_LABELS[mode]());
  const seatsLabel = $derived(String(maxPlayers).padStart(2, "0"));

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (createRoom.isRunning) return;
    const exit = await createRoom.trigger({
      payload: {
        name,
        mode,
        settings: mode === "quiz" ? { maxPlayers, teamMode } : { maxPlayers },
      },
      reactivityKeys: [ROOMS_KEY],
    });
    if (Exit.isSuccess(exit)) await goto(`/app/room/${exit.value.code}`);
  }
</script>

<svelte:head>
  <title>{m.room_create_head_title()}</title>
  <meta name="description" content={m.room_create_head_description()} />
</svelte:head>

<form class="create-page" onsubmit={handleSubmit}>
  <div class="create-meta-band">
    <div class="create-meta" aria-label={m.room_create_meta_aria()}>
      <a class="create-meta__back" href="/app/dashboard" aria-label={m.room_create_back_to_dashboard()}>
        <ArrowLeft />
      </a>
      <span class="create-meta__kicker">
        <i></i>
        {m.room_create_meta_kicker()}
      </span>
      <span class="create-meta__cell">{m.room_layout_mode_label()} <strong>{modeLabel}</strong></span>
      <span class="create-meta__sep">·</span>
      <span class="create-meta__cell">{m.room_layout_seats_label()} <strong>{seatsLabel}</strong></span>
      <span class="create-meta__status" aria-live="polite">
        <i></i>
        {m.room_create_meta_status()}
      </span>
    </div>
  </div>

  <div class="create-column">
  <section class="create-hero">
    <div class="create-hero__lead">
      <span class="create-hero__kicker">
        <i></i>
        {m.room_create_hero_kicker()}
      </span>
      <h1 class="create-hero__title">{m.room_create_hero_title()}</h1>
      <p class="create-hero__help">{m.room_create_hero_help()}</p>
    </div>
    <div class="create-hero__field">
      <label for="name" class="create-hero__label">{m.room_create_form_name_label()}</label>
      <Input
        id="name"
        bind:value={name}
        placeholder={m.room_create_hero_name_placeholder()}
        required
        class="create-hero__input"
        autocomplete="off"
      />
    </div>
  </section>

  <RoomCreateForm
    {mode}
    {maxPlayers}
    {teamMode}
    onModeChange={(next) => (mode = next)}
    onMaxPlayersChange={(next) => (maxPlayers = next)}
    onTeamModeChange={(next) => (teamMode = next)}
  />

  {#if AsyncResult.isFailure(createRoom.result)}
    <Alert variant="error">{m.room_create_form_submit_error()}</Alert>
  {/if}

  <footer class="create-actions">
    <Button
      href="/app/dashboard"
      variant="outline"
      size="lg"
      class="create-actions__cancel"
    >
      {m.room_create_actions_cancel()}
    </Button>
    <Button
      type="submit"
      size="lg"
      class="create-actions__launch"
      disabled={createRoom.isRunning || !name}
    >
      {createRoom.isRunning ? m.room_create_form_submit_loading() : m.room_create_actions_launch()}
      <ArrowRight class="create-actions__icon" />
    </Button>
  </footer>
  </div>
</form>

<style>
  .create-page {
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
    padding-block: clamp(0.85rem, 2.5vw, 1.75rem) 4rem;
    padding-inline: clamp(0.75rem, 3vw, 1.5rem);
    min-height: 100dvh;
  }

  @media (min-width: 960px) {
    .create-page {
      justify-content: center;
      padding-bottom: clamp(0.85rem, 2.5vw, 1.75rem);
    }
  }

  .create-meta-band {
    width: 100%;
  }

  .create-column {
    width: min(100%, 46rem);
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  /* Meta strip */
  .create-meta {
    width: min(100%, 46rem);
    margin-inline: auto;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.9rem;
    padding: 0.6rem 0.7rem 0.6rem 0.6rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    color: #525258;
    font-size: 0.82rem;
  }

  .create-meta__back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    color: rgba(16, 16, 20, 0.62);
    background: transparent;
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
    transition:
      background 160ms,
      color 160ms,
      border-color 160ms;
  }

  .create-meta__back:hover {
    color: #101014;
    background: rgba(16, 16, 20, 0.05);
    border-color: rgba(16, 16, 20, 0.16);
  }

  .create-meta__back :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  .create-meta__kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    padding: 0.32rem 0.62rem 0.32rem 0.55rem;
    color: rgba(16, 16, 20, 0.78);
    font-size: 0.72rem;
    font-weight: 740;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.12);
    border-radius: 999px;
  }

  .create-meta__kicker i {
    width: 0.42rem;
    height: 0.42rem;
    background: #23b7d2;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.18);
  }

  .create-meta__cell {
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
  }

  .create-meta__cell strong {
    color: #101014;
    font-weight: 720;
    font-variant-numeric: tabular-nums;
  }

  .create-meta__sep {
    color: #cdcdd3;
  }

  .create-meta__status {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    margin-left: auto;
    padding: 0.32rem 0.78rem;
    color: #8a6d12;
    font-size: 0.74rem;
    font-weight: 740;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    background: rgba(245, 215, 92, 0.22);
    border: 1px solid rgba(245, 215, 92, 0.55);
    border-radius: 999px;
  }

  .create-meta__status i {
    width: 0.42rem;
    height: 0.42rem;
    background: #f5d75c;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
    animation: create-pulse 2.2s ease-in-out infinite;
  }

  @keyframes create-pulse {
    0%, 100% {
      box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
    }
    50% {
      box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.08);
    }
  }

  /* Dark hero — clone of .lobby-hero */
  .create-hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 1.25rem;
    overflow: hidden;
    padding: clamp(1.25rem, 3vw, 1.75rem);
    color: rgba(255, 255, 255, 0.92);
    background:
      radial-gradient(circle at 86% 30%, rgba(255, 106, 61, 0.16), transparent 14rem),
      radial-gradient(circle at 14% 80%, rgba(35, 183, 210, 0.18), transparent 16rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
    margin-top: 0;
  }

  .create-hero__lead {
    min-width: 0;
  }

  .create-hero__kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.32rem 0.6rem 0.32rem 0.55rem;
    color: #fff;
    font-size: 0.7rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
  }

  .create-hero__kicker i {
    width: 0.42rem;
    height: 0.42rem;
    background: #f5d75c;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
    animation: create-pulse 2.2s ease-in-out infinite;
  }

  .create-hero__title {
    margin: 0.85rem 0 0;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.4rem, 6vw, 3.6rem);
    font-weight: 600;
    line-height: 0.96;
    letter-spacing: 0;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }

  .create-hero__help {
    margin: 0.6rem 0 0;
    max-width: 42ch;
    color: rgba(255, 255, 255, 0.68);
    font-size: 0.88rem;
    line-height: 1.5;
  }

  .create-hero__field {
    align-self: end;
    justify-self: end;
    display: flex;
    flex-direction: column;
    gap: 0.42rem;
    width: 18rem;
    max-width: 100%;
  }

  .create-hero__label {
    color: rgba(255, 255, 255, 0.6);
    font-size: 0.7rem;
    font-weight: 720;
    text-transform: uppercase;
    letter-spacing: 0.15em;
  }

  :global(.create-hero__input) {
    width: 100%;
    height: 3.25rem;
    padding: 0 0.95rem;
    color: #fff;
    font-size: 0.95rem;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: none;
  }

  :global(.create-hero__input::placeholder) {
    color: rgba(255, 255, 255, 0.45);
  }

  :global(.create-hero__input:focus-visible) {
    border-color: rgba(255, 255, 255, 0.45);
    box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.12);
    outline: none;
  }

  /* Footer actions — clone of .lobby-actions */
  .create-actions {
    display: flex;
    align-items: stretch;
    gap: 0.65rem;
  }

  :global(.create-actions__cancel) {
    flex: 0 0 auto;
    min-width: 9rem;
    min-height: 3.25rem;
  }

  :global(.create-actions__launch) {
    flex: 1 1 auto;
    min-height: 3.25rem;
  }

  :global(.create-actions__icon) {
    width: 1.05rem;
    height: 1.05rem;
    margin-left: 0.4rem;
  }

  @media (max-width: 960px) {
    .create-hero {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    .create-hero__field {
      width: 100%;
      justify-self: stretch;
    }
  }

  @media (max-width: 640px) {
    .create-page {
      padding-block: 0.75rem 1.25rem;
      padding-inline: 0.7rem;
      gap: 0.85rem;
    }

    .create-column {
      gap: 0.85rem;
    }

    .create-meta {
      gap: 0.55rem;
      padding: 0.45rem 0.55rem 0.45rem 0.5rem;
      font-size: 0.78rem;
    }

    .create-meta__cell,
    .create-meta__sep,
    .create-meta__status {
      display: none;
    }

    .create-hero {
      padding: 1rem 1rem 1.1rem;
      gap: 0.8rem;
    }

    .create-hero__title {
      margin-top: 0.55rem;
      font-size: clamp(1.95rem, 8.5vw, 2.4rem);
    }

    .create-hero__help {
      margin-top: 0.4rem;
      font-size: 0.82rem;
      line-height: 1.45;
    }

    :global(.create-hero__input) {
      height: 2.85rem;
    }

    .create-actions {
      flex-direction: column;
      gap: 0.5rem;
    }

    :global(.create-actions__cancel),
    :global(.create-actions__launch) {
      min-height: 2.9rem;
    }
  }
</style>
