<script lang="ts">
  import type { GuessOutcome } from "@partyround/game-who-am-i";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    outcome: GuessOutcome;
    /** Who guesses now: the next turn after a miss. */
    nextName: string;
    /** The viewer guesses now. */
    isMyTurn: boolean;
  };

  let { outcome, nextName, isMyTurn }: Props = $props();

  const text = $derived.by(() => {
    const { guess, playerName: name, isMine, isRight } = outcome;
    if (isRight) {
      if (guess === undefined) return m.game_whoami_result_hit_plain({ name });
      return isMine
        ? m.game_whoami_result_hit_you({ guess })
        : m.game_whoami_result_hit_other({ name, guess });
    }
    if (guess === undefined) return m.game_whoami_result_miss_plain({ name, next: nextName });
    if (isMine) return m.game_whoami_result_miss_you({ guess, next: nextName });
    return isMyTurn
      ? m.game_whoami_result_miss_to_you({ name, guess })
      : m.game_whoami_result_miss_other({ name, guess, next: nextName });
  });
</script>

<!-- How the last guess went, as one line with a dot in its colour: a hit in the success colour,
     a miss quiet. Announced as it changes. -->
<p class={["guess-result", outcome.isRight && "is-right"]} role="status">{text}</p>

<style>
  .guess-result {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
  }

  .guess-result::before {
    flex: none;
    width: var(--space-2);
    height: var(--space-2);
    border-radius: var(--pill-radius);
    background: var(--color-foreground-subtle);
    content: "";
  }

  .guess-result.is-right {
    color: var(--color-foreground);
  }

  .guess-result.is-right::before {
    background: var(--color-success);
  }
</style>
