<script lang="ts">
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import * as Card from "$lib/ui/components/card";
  import type { Role } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    role: Role;
    isCurrentUser: boolean;
  };
  let { role, isCurrentUser }: Props = $props();

  const roleName = $derived(role.name ?? m.game_role_card_mystery_default());
  const revealState = $derived(role.isGuessed ? m.game_role_card_revealed() : m.game_role_card_locked());
  const seatLabel = $derived(isCurrentUser ? m.game_role_card_seat_yours() : m.game_role_card_seat_other());
</script>

<Card.Root
  class="role-card {isCurrentUser ? 'role-card--current' : ''} {role.isGuessed ? 'role-card--revealed' : 'role-card--locked'}"
>
  <Card.Content class="role-card__content">
    <div class="role-card__topline">
      <span class="role-card__seat">
        <AvatarCircle name={role.createdTo} size="sm" />
        <span>
          <strong>{role.createdTo}</strong>
          <em>{seatLabel}</em>
        </span>
      </span>
      <span class="role-card__status">{revealState}</span>
    </div>

    <div class="role-card__mystery">
      <img src="/images/props/mystery-role-token.png" alt="" aria-hidden="true" />
      <div>
        <span>{role.isGuessed ? m.game_role_card_identity() : m.game_role_card_secret_identity()}</span>
        <strong>{role.isGuessed ? roleName : m.game_role_card_hidden_name()}</strong>
      </div>
    </div>

    <div class="role-card__footer">
      <span>{m.game_role_card_round({ round: role.round + 1 })}</span>
      <span>{m.game_role_card_card_number({ number: role.position + 1 })}</span>
    </div>
  </Card.Content>
</Card.Root>

<style>
  :global(.role-card) {
    position: relative;
    min-height: 13.25rem;
    gap: 0;
    overflow: hidden;
    padding-block: 0;
    border-radius: 0.65rem;
    background:
      radial-gradient(circle at 96% 0%, rgba(35, 183, 210, 0.12), transparent 9rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.88), rgba(255, 255, 255, 0.66)),
      rgba(255, 255, 255, 0.75);
    box-shadow:
      0 22px 60px rgba(16, 16, 20, 0.09),
      inset 0 1px 0 rgba(255, 255, 255, 0.78);
  }

  :global(.role-card::before) {
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    content: "";
    background: linear-gradient(90deg, #23b7d2, #7a5cff 38%, #ff6a3d 72%, #f5d75c);
  }

  :global(.role-card::after) {
    position: absolute;
    right: -4.5rem;
    bottom: -5rem;
    width: 12rem;
    height: 12rem;
    pointer-events: none;
    content: "";
    background: radial-gradient(circle, rgba(245, 215, 92, 0.16), transparent 68%);
  }

  :global(.role-card--locked) {
    background:
      radial-gradient(circle at 96% 0%, rgba(122, 92, 255, 0.1), transparent 9rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.86), rgba(255, 255, 255, 0.62)),
      rgba(255, 255, 255, 0.74);
  }

  :global(.role-card--current) {
    border-color: rgba(35, 183, 210, 0.5);
    background:
      radial-gradient(circle at 94% 18%, rgba(35, 183, 210, 0.13), transparent 7rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.84), rgba(255, 255, 255, 0.66)),
      rgba(255, 255, 255, 0.72);
    box-shadow:
      0 26px 72px rgba(35, 183, 210, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.78);
  }

  :global(.role-card--revealed) {
    border-color: rgba(245, 183, 0, 0.24);
  }

  :global(.role-card__content) {
    position: relative;
    z-index: 1;
    display: grid;
    min-height: 13.25rem;
    align-content: space-between;
    gap: 1rem;
    padding: 0.95rem;
  }

  .role-card__topline,
  .role-card__seat,
  .role-card__footer,
  .role-card__mystery {
    display: flex;
    min-width: 0;
    align-items: center;
  }

  .role-card__topline,
  .role-card__footer {
    justify-content: space-between;
    gap: 0.75rem;
  }

  .role-card__seat {
    gap: 0.64rem;
  }

  .role-card__seat span {
    display: grid;
    min-width: 0;
    gap: 0.18rem;
  }

  .role-card__seat strong {
    overflow: hidden;
    color: #101014;
    font-size: 0.92rem;
    font-weight: 760;
    line-height: 1.1;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .role-card__seat em {
    color: rgba(16, 16, 20, 0.46);
    font-size: 0.68rem;
    font-style: normal;
    font-weight: 760;
    line-height: 1;
    text-transform: uppercase;
  }

  .role-card__status,
  .role-card__footer {
    font-size: 0.66rem;
    font-weight: 790;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .role-card__status {
    flex-shrink: 0;
    padding: 0.42rem 0.52rem;
    color: rgba(16, 16, 20, 0.62);
    background: rgba(16, 16, 20, 0.055);
    border: 1px solid rgba(16, 16, 20, 0.07);
    border-radius: 999px;
  }

  :global(.role-card--revealed) .role-card__status {
    color: #9a3412;
    background: rgba(245, 215, 92, 0.26);
    border-color: rgba(255, 106, 61, 0.16);
  }

  .role-card__mystery {
    gap: 0.92rem;
    min-height: 5.35rem;
  }

  .role-card__mystery img {
    width: 4.4rem;
    flex-shrink: 0;
    filter: drop-shadow(0 12px 20px rgba(16, 16, 20, 0.14));
  }

  .role-card__mystery div {
    display: grid;
    min-width: 0;
    gap: 0.34rem;
  }

  .role-card__mystery span {
    color: rgba(16, 16, 20, 0.48);
    font-size: 0.7rem;
    font-weight: 780;
    text-transform: uppercase;
  }

  .role-card__mystery strong {
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.9rem, 4.5vw, 2.7rem);
    font-weight: 680;
    line-height: 0.88;
    overflow-wrap: anywhere;
  }

  .role-card__footer {
    color: rgba(16, 16, 20, 0.44);
  }

  @media (max-width: 640px) {
    :global(.role-card),
    :global(.role-card__content) {
      min-height: 11.7rem;
    }

    .role-card__mystery img {
      width: 3.65rem;
    }
  }
</style>
