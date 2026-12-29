<script lang="ts">
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { goto } from "$app/navigation";
  import { Exit } from "effect";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { joinRoomAtom } from "@partyround/client-session";
  import {
    causeMessage,
    isGameInProgress,
    lastGuestName,
    rememberGuestName,
    saveCredentials,
  } from "$lib/core";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    roomCode: string;
  };

  let { roomCode }: Props = $props();
  // A guest coming back after their session ended finds the name they played under.
  let displayName = $state(lastGuestName());
  let submitError = $state<string | null>(null);
  const submitHelperId = "guest-join-submit-helper";
  const registry = getAtomRegistry();
  const join = useAtomAction(joinRoomAtom);
  const joining = $derived(join.isRunning);

  async function handleSubmit() {
    const trimmedName = displayName.trim();
    if (joining || !trimmedName) return;

    submitError = null;
    const exit = await join.trigger({
      params: { code: roomCode },
      payload: { code: roomCode, displayName: trimmedName },
    });
    if (Exit.isFailure(exit)) {
      submitError = isGameInProgress(exit.cause)
        ? m.auth_guest_join_game_in_progress()
        : causeMessage(exit.cause, m.auth_guest_join_submit_error_default());
      return;
    }
    saveCredentials({ userId: exit.value.userId, token: exit.value.token }, registry);
    rememberGuestName(trimmedName);
    await goto(`/app/room/${roomCode}`, { invalidateAll: true });
  }
</script>

<form onsubmit={(e) => { e.preventDefault(); void handleSubmit(); }} class="guest-join-form">
  <div class="guest-join-form__field">
    <Label for="displayName">{m.auth_guest_join_name_label()}</Label>
    <Input
      id="displayName"
      autocomplete="name"
      bind:value={displayName}
      placeholder={m.auth_guest_join_name_placeholder()}
      oninput={() => { submitError = null; }}
      required
    />
  </div>

  {#if submitError}
    <p class="guest-join-form__error" role="alert">
      <CircleAlert aria-hidden="true" />
      <span>{submitError}</span>
    </p>
  {/if}

  <p id={submitHelperId} class="guest-join-form__helper">
    {m.auth_guest_join_submit_helper()}
  </p>

  <Button
    type="submit"
    class="join-submit-button guest-join-form__submit"
    size="lg"
    disabled={joining || !displayName.trim()}
    aria-describedby={submitHelperId}
  >
    {joining ? m.auth_guest_join_submit_loading() : m.auth_guest_join_submit()}
    <ArrowRight />
  </Button>
</form>

<style>
  .guest-join-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .guest-join-form__field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1_5);
  }

  :global(.guest-join-form__submit) {
    width: 100%;
  }

  .guest-join-form__error {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-2_5) var(--space-3);
    color: var(--color-danger-text);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    background: var(--color-danger-soft);
    border-radius: var(--control-radius);
  }

  .guest-join-form__error :global(svg) {
    flex: none;
    width: 1rem;
    height: 1rem;
  }

  .guest-join-form__helper {
    margin: 0;
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
</style>
