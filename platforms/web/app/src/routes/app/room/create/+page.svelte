<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Exit, Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { createdRoomAtom, createRoomAtom, ROOMS_KEY } from "@partyround/client-session";
  import { ArrowLeft, ArrowRight, LoaderCircle } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Alert } from "@partyround/ui/alert";
  import { Label } from "@partyround/ui/label";
  import { RoomCreateForm } from "$lib/modules/room";
  import { GameModeId, type QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  const DEFAULT_SEATS = 8;
  const DEFAULT_MODE: GameModeId = "who-am-i";

  const initialName = $derived(page.url.searchParams.get("name") ?? "");
  const initialMode = $derived(modeFromQuery(page.url.searchParams.get("mode")));

  function modeFromQuery(value: string | null): GameModeId {
    return GameModeId.literals.find((mode) => mode === value) ?? DEFAULT_MODE;
  }

  let name = $state(untrack(() => initialName));
  let mode = $state<GameModeId>(untrack(() => initialMode));
  let maxPlayers = $state(DEFAULT_SEATS);
  let teamMode = $state<QuizTeamMode>("ffa");

  const registry = getAtomRegistry();
  const createRoom = useAtomAction(createRoomAtom);
  // The room exists once the request answers, but its page still has to load; the button keeps
  // saying so until the navigation ends, rather than offering a second launch.
  let opening = $state(false);
  const launching = $derived(createRoom.isRunning || opening);
  const launchLabel = $derived(
    launching ? m.room_create_form_submit_loading() : m.room_create_actions_launch(),
  );

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (launching) return;
    const exit = await createRoom.trigger({
      payload: {
        name,
        mode,
        settings: mode === "quiz" ? { maxPlayers, teamMode } : { maxPlayers },
      },
      reactivityKeys: [ROOMS_KEY],
    });
    if (Exit.isFailure(exit)) return;
    registry.set(createdRoomAtom(exit.value.code), Option.some(exit.value));
    opening = true;
    try {
      await goto(`/app/room/${exit.value.code}`);
    } finally {
      opening = false;
    }
  }
</script>

<svelte:head>
  <title>{m.room_create_head_title()}</title>
  <meta name="description" content={m.room_create_head_description()} />
</svelte:head>

<form class="create-page" onsubmit={handleSubmit}>
  <header class="create-header">
    <a
      class="create-header__back"
      href="/app/dashboard"
      aria-label={m.room_create_back_to_dashboard()}
    >
      <ArrowLeft strokeWidth={1.75} />
    </a>
    <h1 class="create-header__title">{m.room_create_meta_kicker()}</h1>
    <p class="create-header__help">{m.room_create_hero_help()}</p>
  </header>

  <div class="create-card">
    <div class="create-card__field">
      <Label for="name">{m.room_create_form_name_label()}</Label>
      <Input
        id="name"
        bind:value={name}
        placeholder={m.room_create_hero_name_placeholder()}
        required
        autocomplete="off"
      />
    </div>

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

    <footer class="create-card__actions">
      <Button href="/app/dashboard" variant="outline" size="lg">
        {m.room_create_actions_cancel()}
      </Button>
      <Button
        type="submit"
        size="lg"
        class="create-card__launch"
        disabled={launching || !name}
        aria-busy={launching}
      >
        {launchLabel}
        {#if launching}
          <LoaderCircle class="create-card__spinner" aria-hidden="true" />
        {:else}
          <ArrowRight aria-hidden="true" />
        {/if}
      </Button>
    </footer>
  </div>
</form>

<style>
  :global(.create-card__spinner) {
    animation: create-spin 0.9s linear infinite;
  }

  @keyframes create-spin {
    to {
      rotate: 360deg;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.create-card__spinner) {
      animation: none;
    }
  }

  .create-page {
    display: grid;
    gap: var(--space-5);
    width: min(100%, calc(var(--app-shell-max-width, 46rem) + 2 * var(--app-shell-gutter, 1rem)));
    margin-inline: auto;
    padding: var(--space-6) var(--app-shell-gutter, 1rem) var(--space-16);
  }

  .create-header {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas:
      "back title"
      ". help";
    column-gap: var(--space-3);
    row-gap: var(--space-1);
    align-items: center;
  }

  .create-header__back {
    grid-area: back;
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: var(--space-9);
    height: var(--space-9);
    color: var(--color-foreground-muted);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    transition:
      background-color var(--duration-fast) ease,
      color var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-out);
  }

  .create-header__back:active {
    transform: scale(0.97);
  }

  .create-header__back:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .create-header__back :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  @media (hover: hover) and (pointer: fine) {
    .create-header__back:hover {
      color: var(--color-foreground);
      background: var(--color-fill);
    }
  }

  @media (pointer: coarse) {
    .create-header__back {
      width: var(--space-11);
      height: var(--space-11);
    }
  }

  .create-header__title {
    grid-area: title;
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .create-header__help {
    grid-area: help;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .create-card {
    display: grid;
    gap: var(--space-5);
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xs);
  }

  .create-card__field {
    display: grid;
    gap: var(--space-2);
  }

  .create-card__actions {
    display: flex;
    gap: var(--space-2);
    justify-content: flex-end;
    padding-top: var(--space-5);
    border-top: 1px solid var(--color-border);
  }

  .create-card :global(.create-card__launch) {
    min-width: 12rem;
  }

  @media (min-width: 640px) {
    .create-page {
      padding-top: var(--space-10);
    }

    .create-card {
      padding: var(--space-6);
    }
  }

  @media (max-width: 479px) {
    .create-card__actions > :global(*) {
      flex: 1;
    }

    .create-card :global(.create-card__launch) {
      min-width: 0;
      flex: 2;
    }
  }
</style>
