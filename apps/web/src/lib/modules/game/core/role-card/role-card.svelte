<script lang="ts">
  import { PlayerAvatar as AvatarCircle } from "@partyround/ui/avatar";
  import * as Card from "@partyround/ui/card";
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
  const revealState = $derived(role.isGuessed ? m.game_role_card_revealed() : m.game_role_card_locked());
  const seatLabel = $derived(isCurrentUser ? m.game_role_card_seat_yours() : m.game_role_card_seat_other());
  const isRevealed = $derived(role.isGuessed);

  // Two species of card by design — locked = warm frost paper, revealed = dark
  // broadcast surface. The current-user accent flips per species: cyan corner
  // on locked, retained yellow corner with a cyan back-corner on revealed so
  // "this is your seat" reads without overpowering the reveal.
  const cardBg = $derived(
    isRevealed
      ? isCurrentUser
        ? "radial-gradient(circle at 96% 0%, rgba(255, 217, 92, 0.28), transparent 11rem), radial-gradient(circle at 0% 100%, rgba(35, 183, 210, 0.16), transparent 12rem), linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%)"
        : "radial-gradient(circle at 96% 0%, rgba(255, 217, 92, 0.28), transparent 11rem), radial-gradient(circle at 0% 100%, rgba(255, 217, 92, 0.06), transparent 12rem), linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%)"
      : isCurrentUser
        ? "radial-gradient(circle at 96% 16%, rgba(35, 183, 210, 0.14), transparent 8rem), linear-gradient(180deg, rgba(255, 255, 255, 0.88), rgba(255, 255, 255, 0.7)), rgba(255, 255, 255, 0.78)"
        : "radial-gradient(circle at 100% 0%, rgba(16, 16, 20, 0.05), transparent 9rem), linear-gradient(180deg, rgba(255, 255, 255, 0.88), rgba(255, 255, 255, 0.7)), rgba(255, 255, 255, 0.78)",
  );

  const cardBorder = $derived(
    isRevealed
      ? isCurrentUser
        ? "1px solid rgba(255, 217, 92, 0.48)"
        : "1px solid rgba(255, 217, 92, 0.36)"
      : isCurrentUser
        ? "1px solid rgba(35, 183, 210, 0.46)"
        : "1px solid rgba(16, 16, 20, 0.1)",
  );

  const cardShadow = $derived(
    isRevealed
      ? "0 24px 70px rgba(16, 16, 20, 0.22)"
      : isCurrentUser
        ? "0 20px 50px rgba(35, 183, 210, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.84)"
        : "0 14px 36px rgba(16, 16, 20, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.84)",
  );

  const frameModifier = $derived(isRevealed ? "role-card-frame--revealed" : "role-card-frame--locked");
  const currentModifier = $derived(isCurrentUser ? "role-card-frame--current" : "");

  // Built as a single inline-style string because Svelte 5 forbids the
  // `style:` directive on components — we forward through Card.Root's
  // {...restProps} which lands on the underlying div.
  const cardStyle = $derived(
    [
      "position: relative",
      "min-height: var(--role-card-min-height)",
      "gap: 0",
      "padding-block: 0",
      "overflow: hidden",
      "transition: border-color 200ms var(--ease-out), box-shadow 200ms var(--ease-out)",
      `--card-bg: ${cardBg}`,
      `--card-border: ${cardBorder}`,
      `--card-shadow: ${cardShadow}`,
    ].join("; "),
  );
</script>

<div class="role-card-frame {frameModifier} {currentModifier}">
  <Card.Root class="role-card" style={cardStyle}>
    <Card.Content class="role-card__content">
      <div class="role-card__topline">
        <span class="role-card__seat">
          <AvatarCircle name={holderName} size="sm" />
          <span>
            <strong>{holderName}</strong>
            <em>{seatLabel}</em>
          </span>
        </span>
        <span class="role-card__status">
          {#if role.isGuessed}
            <i class="role-card__status-dot" aria-hidden="true"></i>
          {/if}
          {revealState}
        </span>
      </div>

      <div class="role-card__mystery">
        {#if role.isGuessed}
          <strong class="role-card__mystery-name">{roleName}</strong>
        {:else}
          <strong class="role-card__mystery-name role-card__mystery-name--locked">{m.game_role_card_hidden_name()}</strong>
        {/if}
      </div>

      <div class="role-card__footer">
        <span>{m.game_role_card_round({ round: role.round })}</span>
        <span>{m.game_role_card_card_number({ number: role.position + 1 })}</span>
      </div>
    </Card.Content>
    {#if isRevealed}
      <span class="role-card__sweep" aria-hidden="true"></span>
    {/if}
  </Card.Root>
</div>

<style>
  /* Frame owns hover semantics (transform + cascading --card-* var redefinitions)
     without painting its own surface, so there is still only one card layer.
     Card primitive consumes the cascaded vars and transitions smoothly. */
  .role-card-frame {
    --role-card-min-height: 13.5rem;

    border-radius: var(--radius);
    transition: transform 200ms var(--ease-out);
  }

  .role-card-frame--locked:hover {
    --card-border: 1px solid rgba(16, 16, 20, 0.2);
    --card-shadow:
      0 20px 46px rgba(16, 16, 20, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.84);
    transform: translateY(-1px);
  }

  .role-card__content {
    position: relative;
    z-index: 1;
    display: grid;
    min-height: 13.5rem;
    align-content: space-between;
    gap: 0.95rem;
    padding: 1rem 1.05rem;
  }

  /* Single reveal sweep — fires once when the card flips locked→revealed. */
  .role-card__sweep {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(115deg, transparent 30%, rgba(255, 217, 92, 0.42) 50%, transparent 70%);
    border-radius: inherit;
    transform: translateX(-100%);
    animation: role-card-reveal-sweep 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  @keyframes role-card-reveal-sweep {
    to {
      transform: translateX(100%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .role-card__sweep {
      animation: none;
      opacity: 0;
    }
  }

  .role-card__topline,
  .role-card__seat,
  .role-card__footer {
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
    align-items: flex-start;
  }

  .role-card__seat > span {
    display: grid;
    min-width: 0;
    gap: 0.18rem;
  }

  .role-card__seat strong {
    color: #101014;
    font-size: 0.92rem;
    font-weight: 760;
    line-height: 1.15;
    overflow-wrap: anywhere;
    white-space: normal;
  }

  .role-card__seat em {
    color: rgba(16, 16, 20, 0.46);
    font-size: 0.7rem;
    font-style: normal;
    font-weight: 760;
    line-height: 1;
    letter-spacing: 0;
    text-transform: uppercase;
  }

  /* Status as a hairline kicker — not a CRM badge. Yellow dot + caps on revealed. */
  .role-card__status {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    flex-shrink: 0;
    padding: 0;
    color: rgba(16, 16, 20, 0.48);
    font-size: 0.66rem;
    font-weight: 780;
    line-height: 1;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    background: transparent;
    border: none;
    border-radius: 0;
  }

  .role-card__status-dot {
    width: 0.42rem;
    height: 0.42rem;
    background: #f5d75c;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(255, 217, 92, 0.22);
  }

  /* Revealed card sits on dark — flip the colors. */
  .role-card-frame--revealed .role-card__seat strong {
    color: #fff;
  }

  .role-card-frame--revealed .role-card__seat em {
    color: rgba(255, 255, 255, 0.5);
  }

  .role-card-frame--revealed .role-card__status {
    color: #f5d75c;
  }

  .role-card__mystery {
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
    min-width: 0;
  }

  /* Revealed: display-massive Clash, the visual punch that says
     "this row is solved" from across the room. */
  .role-card__mystery-name {
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 680;
    line-height: 0.92;
    letter-spacing: 0;
    overflow-wrap: anywhere;
  }

  /* Locked-card "???": a single restrained glyph in Clash at a tall but quiet
     scale. No bracket decoration, no card-in-card. */
  .role-card__mystery-name--locked {
    color: rgba(16, 16, 20, 0.22);
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 600;
    letter-spacing: 0.08em;
  }

  .role-card__footer {
    color: rgba(16, 16, 20, 0.44);
    font-size: 0.7rem;
    font-weight: 780;
    line-height: 1;
    letter-spacing: 0;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }

  .role-card-frame--revealed .role-card__footer {
    color: rgba(255, 255, 255, 0.46);
  }

  @media (max-width: 640px) {
    .role-card-frame {
      --role-card-min-height: 11.5rem;
    }

    .role-card__content {
      min-height: 11.5rem;
      padding: 0.85rem 0.92rem;
      gap: 0.78rem;
    }

    .role-card__mystery-name,
    .role-card__mystery-name--locked {
      font-size: clamp(1.7rem, 8vw, 2.2rem);
    }
  }
</style>
