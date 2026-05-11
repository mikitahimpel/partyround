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
