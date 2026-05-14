<script lang="ts">
  import * as Card from "$lib/ui/components/card";
</script>

<Card.Root class="room-card room-card-skeleton">
  <Card.Header>
    <div class="skeleton-bar skeleton-bar--title"></div>
    <div class="skeleton-bar skeleton-bar--subtitle"></div>
  </Card.Header>
  <Card.Footer>
    <div class="skeleton-bar skeleton-bar--footer"></div>
  </Card.Footer>
</Card.Root>

<style>
  :global(.room-card-skeleton) {
    animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  }
  .skeleton-bar {
    border-radius: var(--radius-md);
    background: rgba(10, 10, 10, 0.1);
  }
  .skeleton-bar--title {
    height: var(--space-5);
    width: var(--space-32);
  }
  .skeleton-bar--subtitle {
    margin-top: var(--space-2);
    height: var(--space-4);
    width: 12rem;
  }
  .skeleton-bar--footer {
    height: var(--space-3);
    width: var(--space-20);
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
</style>
