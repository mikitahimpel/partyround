<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import type { Role } from "@party-games/schema";

  type Props = {
    role: Role;
    isCurrentUser: boolean;
  };
  let { role, isCurrentUser }: Props = $props();
</script>

<Card.Root class="role-card {isCurrentUser ? 'role-card--current' : ''}">
  <Card.Content class="flex items-center justify-between p-4">
    <span class="font-medium text-neutral-950">{role.createdTo}</span>
    <span class="text-sm font-semibold text-neutral-500">
      {role.isGuessed ? role.name : "???"}
    </span>
  </Card.Content>
</Card.Root>
