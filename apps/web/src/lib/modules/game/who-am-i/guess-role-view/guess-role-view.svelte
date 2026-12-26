<script lang="ts">
  import { Search } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    isSending: boolean;
    onGuess: (guess: string) => void;
  };

  let { isSending, onGuess }: Props = $props();

  let guess = $state("");

  function handleGuess() {
    if (isSending || !guess.trim()) return;
    onGuess(guess.trim());
    guess = "";
  }
</script>

<section class="guess-role-panel" aria-label={m.game_whoami_guess_title()}>
  <div class="guess-role-panel__head">
    <span class="guess-role-panel__eyebrow">
      <Search class="guess-role-panel__eyebrow-icon" />
      {m.game_whoami_guess_eyebrow()}
    </span>
    <h2 class="guess-role-panel__title">{m.game_whoami_guess_title()}</h2>
    <p class="guess-role-panel__copy">{m.game_whoami_guess_description()}</p>
  </div>

  <form onsubmit={(e) => { e.preventDefault(); handleGuess(); }} class="guess-role-panel__form">
    <Label for="role-guess" class="guess-role-panel__label">{m.game_whoami_guess_input_label()}</Label>
    <div class="guess-role-panel__field-row">
      <Input
        id="role-guess"
        bind:value={guess}
        placeholder={m.game_whoami_guess_input_placeholder()}
        class="guess-role-panel__input"
        autocomplete="off"
      />
      <Button
        type="submit"
        class="guess-role-panel__submit"
        disabled={isSending || !guess.trim()}
        size="lg"
      >
        {m.game_whoami_guess_submit()}
      </Button>
    </div>
  </form>
</section>

<style>
  /* Frost panel — single container, horizontal form at lg+. */
  .guess-role-panel {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.4rem 1.5rem;
    background: rgba(255, 255, 255, 0.74);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 28px 80px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(22px);
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .guess-role-panel {
      flex-direction: row;
      align-items: center;
      gap: 1.6rem;
      padding: 1.2rem 1.4rem;
    }
  }

  .guess-role-panel__head {
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .guess-role-panel__head {
      flex: 0 0 auto;
      max-width: 22rem;
    }
  }

  .guess-role-panel__eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    width: fit-content;
    color: rgba(16, 16, 20, 0.6);
    font-size: 0.72rem;
    font-weight: 780;
    line-height: 1;
    letter-spacing: 0;
    text-transform: uppercase;
  }

  :global(.guess-role-panel__eyebrow-icon) {
    width: 0.95rem;
    height: 0.95rem;
  }

  .guess-role-panel__title {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.45rem, 2.4vw, 1.75rem);
    font-weight: 600;
    line-height: 1.05;
    letter-spacing: 0;
  }

  .guess-role-panel__copy {
    margin: 0;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.9rem;
    line-height: 1.5;
  }

  .guess-role-panel__form {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    min-width: 0;
    flex: 1 1 auto;
  }

  /* Screen-reader-only — the heading provides the context. */
  :global(.guess-role-panel__label) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }

  .guess-role-panel__field-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.65rem;
    min-width: 0;
  }

  @media (min-width: 640px) {
    .guess-role-panel__field-row {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.75rem;
    }
  }

  :global(.guess-role-panel__input) {
    min-height: 3.25rem;
    padding-inline: 1.05rem;
    font-size: 1.02rem;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(255, 255, 255, 0.78)),
      rgba(255, 255, 255, 0.82);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.82),
      0 10px 24px rgba(16, 16, 20, 0.05);
  }

  @media (min-width: 1024px) {
    :global(.guess-role-panel__input) {
      min-height: 3.75rem;
      font-size: 1.06rem;
    }
  }

  :global(.guess-role-panel__submit) {
    min-height: 3.25rem;
    padding-inline: 1.4rem;
    background: #101014;
    color: #fff;
    /* Child of the frost panel — radius sits one step under the parent's --radius. */
    border-radius: var(--radius-sm);
    box-shadow:
      0 18px 38px rgba(16, 16, 20, 0.22),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
  }

  @media (min-width: 1024px) {
    :global(.guess-role-panel__submit) {
      min-height: 3.75rem;
      min-width: 12rem;
      font-size: 1.05rem;
    }
  }
</style>
