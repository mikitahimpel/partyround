<script lang="ts">
  import { Exit } from "effect";
  import type { Snippet } from "svelte";
  import { MonitorPlay, Tv } from "@lucide/svelte";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { DISPLAYS_KEY, pairDisplayAtom } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { toast } from "@partyround/ui/toast";
  import { resultError } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import PairedDisplays from "./paired-displays.svelte";
  import { validPairingCode } from "./pairing-code";

  type Props = {
    roomCode: string;
    /** The button that opens the dialog; the header's small "TV" button by default. */
    trigger?: Snippet<[Record<string, unknown>]>;
  };

  let { roomCode, trigger }: Props = $props();

  let open = $state(false);
  let typed = $state("");

  const pair = useAtomAction(pairDisplayAtom);
  const code = $derived(validPairingCode(typed));
  const pairError = $derived(resultError(pair.result, m.display_host_error()));
  const displayUrl = $derived(`${window.location.host}/display`);

  async function handlePair(event: SubmitEvent) {
    event.preventDefault();
    if (code === null || pair.isRunning) return;
    const exit = await pair.trigger({
      params: { code: roomCode },
      payload: { pairingCode: code },
      reactivityKeys: [DISPLAYS_KEY],
    });
    if (Exit.isFailure(exit)) return;
    typed = "";
    toast.success(m.display_host_success());
  }
</script>

<Dialog.Root bind:open onOpenChange={() => pair.reset()}>
  <Dialog.Trigger>
    {#snippet child({ props })}
      {#if trigger}
        {@render trigger(props)}
      {:else}
        <Button
          {...props}
          variant="secondary"
          size="chrome"
          class="pair-trigger"
          aria-label={m.display_host_open_aria()}
        >
          <Tv /><span class="pair-trigger__label">{m.display_host_open()}</span>
        </Button>
      {/if}
    {/snippet}
  </Dialog.Trigger>
  <!-- The code field takes focus as the dialog opens. -->
  <Dialog.Content size="sm" closeLabel={m.ui_close()} onOpenAutoFocus={() => {}}>
    <Dialog.Header>
      <Dialog.Title>{m.display_host_title()}</Dialog.Title>
      <Dialog.Description>{m.display_host_body({ url: displayUrl })}</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
      <form class="pair" onsubmit={handlePair}>
        <Label for="pairing-code">{m.display_host_code_label()}</Label>
        <div class="pair__row">
          <Input
            id="pairing-code"
            class="pair__input"
            bind:value={typed}
            autocomplete="off"
            autocapitalize="characters"
            spellcheck={false}
            maxlength={8}
            placeholder="ABC234"
          />
          <Button type="submit" disabled={code === null || pair.isRunning}>
            {pair.isRunning ? m.display_host_pairing() : m.display_host_pair()}
          </Button>
        </div>
        {#if pairError}
          <p class="pair__error" role="alert">{pairError}</p>
        {/if}
      </form>
      {#if open}
        <PairedDisplays {roomCode} />
      {/if}
    </Dialog.Body>
    <Dialog.Footer>
      <Button
        href="/display?pair={encodeURIComponent(roomCode)}"
        target="_blank"
        variant="ghost"
        aria-label={m.display_host_open_here_aria()}
      >
        <MonitorPlay />{m.display_host_open_here()}
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>


<style>
  /* On a phone the header's TV button is its icon alone, so the room's name keeps its room. */
  @media (max-width: 639px) {
    :global(.pair-trigger) {
      width: var(--control-height-sm);
      padding: 0;
    }

    .pair-trigger__label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  .pair {
    display: grid;
    gap: var(--space-2);
  }

  .pair__row {
    display: flex;
    gap: var(--space-2);
  }

  .pair :global(.pair__input) {
    flex: 1;
    font-variant-numeric: tabular-nums;
  }

  .pair__error {
    margin: 0;
    color: var(--color-danger-text);
    font-size: var(--text-callout);
  }
</style>
