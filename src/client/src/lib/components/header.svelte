<script lang="ts">
  import DotsVerticalIcon from "@tabler/icons-svelte/icons/dots-vertical";
  import LogoutIcon from "@tabler/icons-svelte/icons/logout";
  import UserCircleIcon from "@tabler/icons-svelte/icons/user-circle";
  import * as Avatar from "$lib/ui/components/avatar";
  import * as DropdownMenu from "$lib/ui/components/dropdown-menu";
  import { authClient } from "$lib/infra/auth";
  import { goto } from "$app/navigation";
  import { queryClient } from "$lib/infra/query";
  import { Button } from "$lib/ui/components/button";

  const sessionQuery = authClient.useSession();

  export async function handleSignOut() {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          queryClient.invalidateQueries();
          goto("/");
        },
        onError: (error) => {
          console.error("Sign out failed:", error);
        },
      },
    });
  }
</script>

<div>
  <div class="flex flex-row items-center justify-between px-4 py-2 md:px-6">
    {#if $sessionQuery.data?.user}
      {@const user = $sessionQuery.data.user}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button
              {...props}
              variant="ghost"
              size="lg"
              class="flex items-center gap-2 px-2 py-1.5 hover:bg-accent rounded-lg data-[state=open]:bg-accent"
            >
              <Avatar.Root class="size-8 rounded-lg">
                <Avatar.Image alt={user.name} />
                <Avatar.Fallback class="rounded-lg">{user.name?.substring(0, 2) || 'U'}</Avatar.Fallback>
              </Avatar.Root>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-medium">{user.name || user.email?.split("@")[0]}</span>
                <span class="text-muted-foreground truncate text-xs">
                  {user.email}
                </span>
              </div>
              <DotsVerticalIcon class="ml-auto size-4" />
            </Button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content
          class="min-w-56 rounded-lg"
          side="bottom"
          align="end"
          sideOffset={4}
        >
          <DropdownMenu.Group>
            <DropdownMenu.Item>
              <UserCircleIcon />
              Account
            </DropdownMenu.Item>
          </DropdownMenu.Group>
          <DropdownMenu.Separator />
          <DropdownMenu.Item onclick={() => handleSignOut()}>
            <LogoutIcon />
            Log out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    {/if}
    <div class="flex items-center gap-2"></div>
  </div>
</div>
