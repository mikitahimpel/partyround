<script lang="ts">
  import * as m from "$lib/paraglide/messages";
  import ActionCard from "../action-card.svelte";
  import RoleField from "../role-field.svelte";

  type Props = {
    isSending: boolean;
    onGuess: (guess: string) => void;
  };

  let { isSending, onGuess }: Props = $props();

  let guess = $state("");

  function submit(value: string) {
    onGuess(value);
    guess = "";
  }
</script>

<ActionCard>
  <RoleField
    id="who-am-i-guess"
    label={m.game_whoami_guess_input_label()}
    placeholder={m.game_whoami_guess_input_placeholder()}
    submitLabel={m.game_whoami_guess_submit()}
    sendingLabel={m.game_whoami_guess_sending()}
    {isSending}
    bind:value={guess}
    onSubmit={submit}
  />
</ActionCard>
