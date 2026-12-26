<script lang="ts">
  import { Badge } from "@partyround/ui/badge";
  import { PlayerAvatar, playerColor } from "@partyround/ui/avatar";
  import type { Role } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    role: Role;
    isCurrentUser: boolean;
    seatName?: string;
  };
  let { role, isCurrentUser, seatName }: Props = $props();

  const holderName = $derived(seatName ?? role.createdTo);
  const roleName = $derived(role.name ?? m.game_role_card_mystery_default());
  const isRevealed = $derived(role.isGuessed);
  const seatLabel = $derived(
    isCurrentUser ? m.game_role_card_seat_yours() : m.game_role_card_seat_other(),
  );
</script>

<div
  class={[
    "role-card-frame",
    isRevealed ? "role-card-frame--revealed" : "role-card-frame--locked",
    { "role-card-frame--current": isCurrentUser },
  ]}
>
  <article class="role-card" style:--seat-color={playerColor(holderName)}>
    <header class="role-card__topline">
      <PlayerAvatar name={holderName} size="sm" />
      <span class="role-card__seat">
        <strong>{holderName}</strong>
        <span>{seatLabel}</span>
      </span>
      <Badge variant={isRevealed ? "success" : "neutral"}>
        {isRevealed ? m.game_role_card_revealed() : m.game_role_card_locked()}
      </Badge>
    </header>

    {#if isRevealed}
      <p class="role-card__name">{roleName}</p>
    {:else}
      <div class="role-card__sealed">
        <span class="role-card__sealed-bar" aria-hidden="true"></span>
        <span class="role-card__sealed-bar role-card__sealed-bar--short" aria-hidden="true"></span>
        <span class="role-card__sr">{m.game_role_card_secret_identity()}</span>
      </div>
    {/if}

    <footer class="role-card__footer">
      <span>{m.game_role_card_round({ round: role.round })}</span>
      <span>{m.game_role_card_card_number({ number: role.position + 1 })}</span>
    </footer>
  </article>
</div>

<style>
  .role-card-frame {
    min-width: 0;
  }

  .role-card {
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: var(--space-4);
    min-height: 11rem;
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-xs);
  }

  .role-card-frame--current .role-card {
    border-color: var(--color-border-strong);
  }

  .role-card__topline {
    display: flex;
    align-items: center;
    gap: var(--space-2_5);
    min-width: 0;
  }

  .role-card__seat {
    display: grid;
    flex: 1;
    min-width: 0;
  }

  .role-card__seat strong {
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-body--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .role-card__seat span {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }

  .role-card__name {
    align-self: center;
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
    overflow-wrap: anywhere;
    animation: role-card-reveal var(--duration-enter) var(--ease-out) both;
  }

  .role-card__sealed {
    position: relative;
    display: grid;
    align-content: center;
    gap: var(--space-2);
    padding: var(--space-3);
    background: var(--color-fill);
    border-radius: var(--radius-md);
  }

  .role-card__sealed-bar {
    width: 70%;
    height: var(--space-3);
    background: color-mix(in oklch, var(--seat-color) 55%, transparent);
    border-radius: var(--radius-xs);
  }

  .role-card__sealed-bar--short {
    width: 40%;
    background: var(--color-fill-active);
  }

  .role-card__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .role-card__footer {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
    font-variant-numeric: tabular-nums;
  }

  @keyframes role-card-reveal {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .role-card__name {
      animation: none;
    }
  }
</style>
