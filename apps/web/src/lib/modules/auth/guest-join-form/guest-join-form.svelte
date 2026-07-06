<script lang="ts">
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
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

  .guest-join-form__error {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2_5) var(--space-3_5);
    margin-bottom: 0;
    color: #8a2a18;
    font-size: var(--text-sm);
    font-weight: var(--font-semibold);
    background: linear-gradient(180deg, rgba(255, 240, 234, 0.92), rgba(255, 230, 222, 0.78));
    border: 1px solid rgba(220, 90, 60, 0.22);
    border-radius: var(--radius-lg);
    box-shadow:
      0 8px 22px rgba(220, 90, 60, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.6);
    text-align: left;
  }

  .guest-join-form__error :global(svg) {
    flex: none;
    width: 1.05rem;
    height: 1.05rem;
    color: #c8421f;
  }

  .guest-join-form__helper {
    margin: calc(-1 * var(--space-1)) 0 0;
    color: rgba(16, 16, 20, 0.64);
    font-size: var(--text-sm);
    font-weight: var(--font-medium);
    line-height: 1.45;
    text-align: left;
  }

  :global(.join-submit-button.join-submit-button:disabled) {
    color: rgba(16, 16, 20, 0.62);
    opacity: 1;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0.46)),
      rgba(16, 16, 20, 0.055);
    border: 1px solid rgba(16, 16, 20, 0.1);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.72),
      0 10px 24px rgba(16, 16, 20, 0.045);
  }

  :global(.join-submit-button.join-submit-button:disabled svg) {
    color: rgba(16, 16, 20, 0.34);
  }

  :global(.join-submit-button:focus-visible) {
    outline: 2px solid rgba(255, 255, 255, 0.85);
    outline-offset: 2px;
  }
</style>
