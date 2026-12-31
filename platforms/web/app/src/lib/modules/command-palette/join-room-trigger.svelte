<script lang="ts">
  import type { Snippet } from "svelte";
  import { goto } from "$app/navigation";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { localeHref } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { isCompleteRoomCode, normalizeRoomCode } from "./palette-machine";

  type Props = {
    class?: string;
    children: Snippet;
  };

  let { class: className = "", children }: Props = $props();

  let open = $state(false);
  let code = $state("");
  const complete = $derived(isCompleteRoomCode(code));
  // The hint shows once a code is under way and not yet whole.
  const hint = $derived(code.length > 0 && !complete ? m.command_palette_code_incomplete() : "");

  function join(event: SubmitEvent) {
    event.preventDefault();
    if (!complete) return;
    open = false;
    void goto(localeHref(`/join/${code}`));
  }
</script>

<!-- Joining is its own small dialog, a bottom sheet on a phone like every other: the code field
     and one Join button, no keyboard hints. -->
<Dialog.Root bind:open onOpenChange={() => (code = "")}>
  <Dialog.Trigger>
    {#snippet child({ props })}
      <button {...props} type="button" class={className}>{@render children()}</button>
    {/snippet}
  </Dialog.Trigger>
  <Dialog.Content size="sm" closeLabel={m.ui_close()}>
    <Dialog.Header>
      <Dialog.Title>{m.command_palette_join_room()}</Dialog.Title>
      <Dialog.Description>{m.join_dialog_description()}</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
      <form id="join-room-form" onsubmit={join}>
        <Field
          id="join-room-code"
          label={m.command_palette_code_placeholder()}
          help={hint || undefined}
        >
          {#snippet children(attributes)}
            <Input
              {...attributes}
              class="join-room__code"
              value={code}
              oninput={(event) => (code = normalizeRoomCode(event.currentTarget.value))}
              autocomplete="off"
              autocapitalize="characters"
              spellcheck={false}
              maxlength={6}
              placeholder="ABC234"
            />
          {/snippet}
        </Field>
      </form>
    </Dialog.Body>
    <Dialog.Footer>
      <Button type="submit" form="join-room-form" disabled={!complete}>
        {m.join_dialog_submit()}
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

<style>
  form :global(.join-room__code) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: var(--text-title-2);
    letter-spacing: 0.08em;
  }
</style>
