<script lang="ts">
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import * as Card from "$lib/ui/components/card";
  import type { Role } from "@partyround/schema";

  type Props = {
    role: Role;
    isCurrentUser: boolean;
  };
  let { role, isCurrentUser }: Props = $props();

  const roleName = $derived(role.name ?? "Mystery role");
  const revealState = $derived(role.isGuessed ? "Revealed" : "Locked");
  const seatLabel = $derived(isCurrentUser ? "Your seat" : "Player seat");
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
        <span>{role.isGuessed ? "Identity" : "Secret identity"}</span>
        <strong>{role.isGuessed ? roleName : "???"}</strong>
      </div>
    </div>

    <div class="role-card__footer">
      <span>Round {role.round + 1}</span>
      <span>Card {role.position + 1}</span>
    </div>
  </Card.Content>
</Card.Root>
