<script lang="ts">
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { joinRoomAsGuest } from "$lib/modules/room";
  import { getSessionStore, getApiClient } from "$lib/core";
  import * as m from "$lib/paraglide/messages";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();

  type Props = {
    roomCode: string;
  };

  let { roomCode }: Props = $props();
  let displayName = $state("");
  let joining = $state(false);
  let submitError = $state<string | null>(null);
  const submitHelperId = "guest-join-submit-helper";

  async function handleSubmit() {
    const trimmedName = displayName.trim();
    if (joining || !trimmedName) return;

    joining = true;
    submitError = null;
    try {
      await joinRoomAsGuest(apiClient, sessionStore, roomCode, trimmedName);
    } catch (error) {
      submitError = error instanceof Error && error.message
        ? error.message
        : m.auth_guest_join_submit_error_default();
    } finally {
      joining = false;
    }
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
    border-radius: var(--radius-md);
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
