<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { Check, Copy, Link } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import { useInvite } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    roomCode: string;
  };

  let { roomCode }: Props = $props();

  const COPIED_RESET_MS = 2000;

  const invite = useInvite(() => roomCode);
  let inviteUrl = $state("");
  let codeCopied = $state(false);
  let codeCopiedTimer: ReturnType<typeof setTimeout> | null = null;

  onMount(() => {
    inviteUrl = invite.inviteUrl();
  });

  onDestroy(() => {
    if (codeCopiedTimer) clearTimeout(codeCopiedTimer);
  });

  function markCodeCopied() {
    codeCopied = true;
    if (codeCopiedTimer) clearTimeout(codeCopiedTimer);
    codeCopiedTimer = setTimeout(() => {
      codeCopied = false;
      codeCopiedTimer = null;
    }, COPIED_RESET_MS);
  }

  async function copyRoomCode() {
    try {
      await navigator.clipboard.writeText(roomCode);
      toast.success(m.room_invite_code_copied_toast());
      markCodeCopied();
    } catch {
      // The browser already explains a refused clipboard; the card stays as it is.
    }
  }

  function copyInviteLink() {
    invite.copy().catch(() => {
      // The browser already explains a refused clipboard; the card stays as it is.
    });
  }

  function selectField(event: FocusEvent) {
    const field = event.currentTarget as HTMLInputElement;
    field.select();
  }
</script>

<section class="invite-card" aria-label={m.room_invite_players_title()}>
  <div class="invite-card__code-block">
    <span class="invite-card__eyebrow">{m.room_layout_code_card_kicker()}</span>
    <p class="invite-card__code" aria-label={`${m.room_layout_code_card_kicker()} ${roomCode}`}>
      {roomCode}
    </p>
    <p class="invite-card__help">{m.room_layout_code_card_help()}</p>
  </div>

  <div class="invite-card__share">
    <label class="invite-card__field">
      <Link class="invite-card__field-icon" aria-hidden="true" />
      <span class="invite-card__sr">{m.room_invite_players_title()}</span>
      <input
        class="invite-card__url"
        type="text"
        readonly
        value={inviteUrl}
        onfocus={selectField}
      />
    </label>
    <div class="invite-card__actions">
      <Button variant="outline" onclick={copyInviteLink}>
        {#if invite.copied}
          <Check aria-hidden="true" />
          {m.room_invite_copied()}
        {:else}
          <Copy aria-hidden="true" />
          {m.room_invite_copy_link()}
        {/if}
      </Button>
      <Button variant="outline" onclick={copyRoomCode}>
        {#if codeCopied}
          <Check aria-hidden="true" />
          {m.room_invite_copied()}
        {:else}
          {m.room_invite_copy_code()}
        {/if}
      </Button>
    </div>
  </div>
</section>

<style>
  .invite-card {
    display: grid;
    gap: var(--space-5);
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xs);
  }

  .invite-card__code-block {
    display: grid;
    gap: var(--space-1);
    min-width: 0;
  }

  .invite-card__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-micro--line-height);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .invite-card__code {
    margin: 0;
    color: var(--color-foreground);
    font-family: var(--font-mono);
    font-size: var(--text-display);
    font-weight: var(--text-display--font-weight);
    line-height: var(--text-display--line-height);
    letter-spacing: 0.08em;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }

  .invite-card__help {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .invite-card__share {
    display: grid;
    gap: var(--space-2);
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }

  .invite-card__field {
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
  }

  .invite-card__field :global(.invite-card__field-icon) {
    position: absolute;
    left: var(--space-3);
    width: var(--space-4);
    height: var(--space-4);
    color: var(--color-foreground-subtle);
    pointer-events: none;
  }

  .invite-card__url {
    width: 100%;
    min-width: 0;
    height: var(--space-9);
    padding: 0 var(--space-3) 0 var(--space-9);
    color: var(--color-foreground-muted);
    font-family: var(--font-mono);
    font-size: var(--text-callout);
    text-overflow: ellipsis;
    background: var(--color-surface-sunken);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    outline: none;
    transition: border-color var(--duration-fast) ease;
  }

  .invite-card__url:focus-visible {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }

  .invite-card__actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .invite-card__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (pointer: coarse) {
    .invite-card__url {
      height: var(--space-11);
      font-size: var(--text-body-lg);
    }
  }

  @media (min-width: 768px) {
    .invite-card {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
      align-items: end;
      gap: var(--space-8);
      padding: var(--space-6);
    }

    .invite-card__share {
      padding-top: 0;
      border-top: 0;
    }
  }

  /* The room code is the lobby's one display moment; on a desk it reads from across the room. */
  @media (min-width: 1024px) {
    .invite-card__code {
      font-size: calc(var(--text-display) * 1.4);
      line-height: 1.1;
    }
  }
</style>
