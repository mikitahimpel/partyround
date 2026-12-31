<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { goto } from "$app/navigation";
  import { isCompleteRoomCode, normalizeRoomCode } from "$lib/modules/command-palette";
  import * as m from "$lib/paraglide/messages";

  // Another try at a code, on the join page that just said the last one leads nowhere.
  let code = $state("");
  const complete = $derived(isCompleteRoomCode(code));

  async function handleSubmit() {
    if (!complete) return;
    await goto(`/join/${encodeURIComponent(code)}`);
  }
</script>

<form onsubmit={(e) => { e.preventDefault(); void handleSubmit(); }} class="room-code-form">
  <div class="room-code-form__field">
    <Label for="roomCode">{m.auth_guest_join_code_label()}</Label>
    <Input
      id="roomCode"
      class="room-code-form__input"
      value={code}
      oninput={(e) => { code = normalizeRoomCode(e.currentTarget.value); e.currentTarget.value = code; }}
      placeholder={m.auth_guest_join_code_placeholder()}
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      enterkeyhint="go"
      required
    />
  </div>

  <Button type="submit" class="room-code-form__submit" size="lg" disabled={!complete}>
    {m.auth_guest_join_code_submit()}
    <ArrowRight />
  </Button>
</form>

<style>
  .room-code-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .room-code-form__field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1_5);
  }

  :global(.room-code-form__input) {
    font-family: var(--font-mono);
    letter-spacing: 0.04em;
  }

  :global(.room-code-form__submit) {
    width: 100%;
  }
</style>
