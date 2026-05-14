<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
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

  async function handleSubmit() {
    const trimmedName = displayName.trim();
    if (joining || !trimmedName) return;

    joining = true;
    try {
      await joinRoomAsGuest(apiClient, sessionStore, roomCode, trimmedName);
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
      bind:value={displayName}
      placeholder={m.auth_guest_join_name_placeholder()}
      required
    />
  </div>

  <Button
    type="button"
    onclick={handleSubmit}
    class="join-submit-button guest-join-form__submit"
    size="lg"
    disabled={joining || !displayName.trim()}
  >
    {joining ? m.auth_guest_join_submit_loading() : m.auth_guest_join_submit()}
    <ArrowRight />
  </Button>
</form>

<style>
  .guest-join-form > :global(* + *) {
    margin-top: var(--space-5);
  }
  .guest-join-form__field {
    text-align: left;
  }
  .guest-join-form__field > :global(* + *) {
    margin-top: var(--space-2);
  }
  :global(.guest-join-form__submit) {
    width: 100%;
  }

  :global(.join-submit-button:disabled) {
    color: rgba(16, 16, 20, 0.42);
    opacity: 1;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0.46)),
      rgba(16, 16, 20, 0.055);
    border: 1px solid rgba(16, 16, 20, 0.1);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.72),
      0 10px 24px rgba(16, 16, 20, 0.045);
  }

  :global(.join-submit-button:disabled svg) {
    color: rgba(16, 16, 20, 0.24);
  }
</style>
