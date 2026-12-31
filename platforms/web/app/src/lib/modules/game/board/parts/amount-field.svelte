<script lang="ts">
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { EntryRow } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    id: string;
    label: string;
    /** What the amount may be ("From 0 to 400"), under the field. */
    help: string;
    /** How many have sent theirs, on the label's line. */
    count: string;
    /** A likely amount, shown greyed until the player types. */
    placeholder: string;
    value: string;
    submitLabel: string;
    /** The typed amount is a number in range and nothing is on its way. */
    canSubmit: boolean;
    onSubmit: () => void;
  };

  let {
    id,
    label,
    help,
    count,
    placeholder,
    value = $bindable(),
    submitLabel,
    canSubmit,
    onSubmit,
  }: Props = $props();

  const helpId = $derived(`${id}-help`);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit();
  }
</script>

<!-- A bid or a wager: the amount with its unit inside the field, and the button that sends it
     beside it (under it on a phone), so the field never stands alone looking switched off. -->
<form onsubmit={submit}>
  <Field {id} {label}>
    {#snippet trailing()}{count}{/snippet}
    {#snippet children(attributes)}
      <EntryRow short>
        {#snippet field()}
          <div class="amount-field">
            <Input
              {...attributes}
              aria-describedby={helpId}
              class="amount-field__input"
              bind:value
              {placeholder}
              inputmode="numeric"
              autocomplete="off"
              enterkeyhint="send"
            />
            <span class="amount-field__unit" aria-hidden="true">{m.game_board_amount_unit()}</span>
          </div>
        {/snippet}
        {#snippet note()}<p class="amount-field__help" id={helpId}>{help}</p>{/snippet}
        {#snippet action()}
          <Button type="submit" size="lg" disabled={!canSubmit}>{submitLabel}</Button>
        {/snippet}
      </EntryRow>
    {/snippet}
  </Field>
</form>

<style>
  .amount-field {
    position: relative;
  }

  /* Room on the trailing side for the unit, which sits inside the field after the digits. */
  .amount-field :global(.amount-field__input) {
    padding-right: var(--space-16);
    font-variant-numeric: tabular-nums;
  }

  .amount-field__help {
    margin: 0;
  }

  .amount-field__unit {
    position: absolute;
    top: 50%;
    right: var(--space-4);
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    pointer-events: none;
    transform: translateY(-50%);
  }
</style>
