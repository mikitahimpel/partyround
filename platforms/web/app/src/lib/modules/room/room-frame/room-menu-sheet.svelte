<script lang="ts">
  import type { Snippet } from "svelte";
  import LogOut from "@lucide/svelte/icons/log-out";
  import Trophy from "@lucide/svelte/icons/trophy";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    open: boolean;
    name: string;
    meta: ReadonlyArray<string>;
    leaveHref: string;
    /** The evening's summary, once the room's games are over. */
    summaryHref?: string;
    /** The host's steps for the room, when the viewer runs it. */
    children?: Snippet;
  };

  let { open = $bindable(), name, meta, leaveHref, summaryHref, children }: Props = $props();
</script>

<!-- The room's own sheet, from ⋯ or a tap on its name: the whole name the bar shortens, what the
     room is, the host's steps, and the way out. A bottom sheet on a phone. -->
<Dialog.Root bind:open>
  <Dialog.Content size="sm" closeLabel={m.ui_close()}>
    <Dialog.Header>
      <Dialog.Title class="room-menu__name">{name}</Dialog.Title>
      <Dialog.Description>{meta.join(" · ")}</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
      <div class="room-menu__steps">
        {#if summaryHref}
          <Button href={summaryHref} onclick={() => (open = false)}>
            <Trophy aria-hidden="true" />
            {m.room_menu_summary()}
          </Button>
        {/if}
        {@render children?.()}
        <Button variant="secondary" href={leaveHref} onclick={() => (open = false)}>
          <LogOut aria-hidden="true" />
          {m.room_menu_leave()}
        </Button>
      </div>
    </Dialog.Body>
  </Dialog.Content>
</Dialog.Root>

<style>
  /* The full name, however long: it wraps between words, never cut. */
  :global(.room-menu__name) {
    overflow-wrap: break-word;
    text-wrap: balance;
  }

  .room-menu__steps {
    display: grid;
    gap: var(--space-2);
  }

  .room-menu__steps :global(.host-bar) {
    display: grid;
    gap: var(--space-2);
  }
</style>
