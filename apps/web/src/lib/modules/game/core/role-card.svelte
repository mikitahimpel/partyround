<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import type { Role } from "@party-games/schema";

  interface Props {
    role: Role;
    isCurrentUser: boolean;
  }

  let { role, isCurrentUser }: Props = $props();
</script>

<Card.Root class={isCurrentUser ? "border-blue-500" : ""}>
  <Card.Content class="p-4 flex justify-between items-center">
    <span class="font-medium text-white">{role.createdTo}</span>
    <span class="text-sm text-white/60">
      {role.isGuessed ? role.name : "???"}
    </span>
  </Card.Content>
</Card.Root>
