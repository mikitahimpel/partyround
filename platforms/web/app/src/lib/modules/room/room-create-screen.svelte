<script lang="ts">
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Section } from "@partyround/ui/section";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { Exit, Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { createdRoomAtom, createRoomAtom, ROOMS_KEY } from "@partyround/client-session";
  import { ArrowRight, LoaderCircle } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Alert } from "@partyround/ui/alert";
  import { Field } from "@partyround/ui/field";
  import RoomCreateForm from "./room-create-form/room-create-form.svelte";
  import type { GameModeId, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";

  const DEFAULT_SEATS = 8;
  const DEFAULT_MODE: GameModeId = "who-am-i";

  type Props = {
    /** From the dashboard's Quick create: the name and game typed there. */
    initialName?: string;
    initialMode?: GameModeId;
  };

  let { initialName = "", initialMode = DEFAULT_MODE }: Props = $props();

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
        settings: {
          maxPlayers,
          language: getLocale(),
          ...(mode === "quiz" ? { teamMode } : {}),
        },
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


<AppPage width="narrow" class="create-page">
  <AppPageHeader
    title={m.room_create_meta_kicker()}
    subtitle={m.room_create_hero_help()}
    backHref="/app/dashboard"
    backLabel={m.room_create_back_to_dashboard()}
  />

  <form id="create-room" onsubmit={handleSubmit}>
    <Section>
      <Field id="name" label={m.room_create_form_name_label()}>
        {#snippet children(attributes)}
          <Input
            {...attributes}
            bind:value={name}
            placeholder={m.room_create_hero_name_placeholder()}
            required
            autocomplete="off"
          />
        {/snippet}
      </Field>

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
    </Section>
  </form>

  <ActionBar>
    {#snippet secondary()}
      <Button href="/app/dashboard" variant="outline">
        {m.room_create_actions_cancel()}
      </Button>
    {/snippet}
    <Button
      type="submit"
      form="create-room"
      class="create-launch"
      disabled={launching || !name}
      aria-busy={launching}
    >
      {launchLabel}
      {#if launching}
        <LoaderCircle class="create-launch__spinner" aria-hidden="true" />
      {:else}
        <ArrowRight aria-hidden="true" />
      {/if}
    </Button>
  </ActionBar>
</AppPage>

<style>
  :global(.create-launch__spinner) {
    animation: create-spin 0.9s linear infinite;
  }

  @keyframes create-spin {
    to {
      rotate: 360deg;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.create-launch__spinner) {
      animation: none;
    }
  }

  @media (min-width: 480px) {
    :global(.create-launch) {
      min-width: 12rem;
    }
  }
</style>
