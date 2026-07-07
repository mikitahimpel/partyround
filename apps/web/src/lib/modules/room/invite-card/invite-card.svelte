<script lang="ts">
  import { onMount } from "svelte";
  import { Copy, Check } from "@lucide/svelte";
  import { useInvite } from "../use-invite.svelte";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    roomCode: string;
  };
  let { roomCode }: Props = $props();

  const invite = useInvite(() => roomCode);
  let resolvedUrl = $state("");
  let displayUrl = $derived(resolvedUrl ? stripScheme(resolvedUrl) : "");
  // Split the URL into "<host>/join/" + "<roomCode>" so the eye reads the code
  // once at full opacity instead of the URL shouting the code a second time.
  let urlHost = $derived(splitHost(displayUrl, roomCode));
  let urlCode = $derived(splitCode(displayUrl, roomCode));

  onMount(() => {
    resolvedUrl = invite.inviteUrl();
  });

  function stripScheme(url: string) {
    return url.replace(/^https?:\/\//, "");
  }

  function splitHost(url: string, code: string) {
    if (!url) return "";
    const idx = url.lastIndexOf(code);
    return idx === -1 ? url : url.slice(0, idx);
  }

  function splitCode(url: string, code: string) {
    if (!url) return "";
    const idx = url.lastIndexOf(code);
    return idx === -1 ? "" : url.slice(idx);
  }

  function activate() {
    invite.copy().catch(() => {
      // Clipboard rejection (e.g. http origin) is handled by the toast surface in useInvite.
    });
  }
</script>

<button
  type="button"
  class="invite-card"
  class:is-flash={invite.copied}
  onclick={activate}
  aria-label={m.room_invite_copy_link()}
  aria-live="polite"
>
  <span class="invite-card__eyebrow">
    {#if invite.copied}
      <Check class="invite-card__eyebrow-icon" />
      {m.room_invite_copied()}
    {:else}
      <Copy class="invite-card__eyebrow-icon" />
      {m.room_invite_copy_link()}
    {/if}
  </span>
  <span class="invite-card__url" title={resolvedUrl}>
    {#if urlCode}
      <span class="invite-card__url-host">{urlHost}</span><span class="invite-card__url-code">{urlCode}</span>
    {:else}
      {displayUrl || "—"}
    {/if}
  </span>
  <span class="invite-card__hint">{m.room_invite_card_hint()}</span>
</button>

<style>
  /* Quiet utility inside the hero — hairline border + soft fill only. No drop
     shadow: the hero already owns the depth. */
  .invite-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.55rem;
    width: 14rem;
    padding: 0.85rem 1rem;
    text-align: left;
    color: #fff;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: var(--radius);
    backdrop-filter: blur(14px);
    cursor: pointer;
    transition: background 200ms, border-color 200ms;
  }

  .invite-card:hover {
    background: rgba(255, 255, 255, 0.09);
    border-color: rgba(255, 255, 255, 0.24);
  }

  .invite-card:active {
    background: rgba(255, 255, 255, 0.07);
  }

  .invite-card.is-flash {
    background: rgba(35, 183, 210, 0.16);
    border-color: rgba(35, 183, 210, 0.6);
  }

  .invite-card__eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    color: rgba(255, 255, 255, 0.86);
    font-size: 0.72rem;
    font-weight: 720;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  :global(.invite-card__eyebrow-icon) {
    width: 0.9rem;
    height: 0.9rem;
  }

  .invite-card__url {
    width: 100%;
    overflow: hidden;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1rem;
    font-weight: 640;
    line-height: 1.2;
    letter-spacing: 0;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .invite-card__url-host {
    color: rgba(255, 255, 255, 0.72);
    font-weight: 560;
  }

  .invite-card__url-code {
    color: #fff;
    margin-left: 0.08rem;
    font-weight: 760;
  }

  .invite-card__hint {
    color: rgba(255, 255, 255, 0.58);
    font-size: 0.78rem;
    font-weight: 500;
    line-height: 1.35;
  }
</style>
