<div class="row">
  <span class="thumb"></span>
  <div class="body">
    <div class="name"></div>
    <div class="meta"></div>
  </div>
</div>

<style>
  .row {
    display: grid;
    grid-template-columns: 4rem 1fr auto;
    gap: 1rem;
    align-items: center;
    padding: 1rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    pointer-events: none;
  }

  .body {
    min-width: 0;
  }

  .thumb {
    width: 4rem;
    height: 4rem;
    background: linear-gradient(110deg, #ececea 8%, #f5f4ef 18%, #ececea 33%);
    background-size: 200% 100%;
    border-radius: 0.5rem;
    animation: room-row-shimmer 1.4s linear infinite;
  }

  .name,
  .meta {
    height: 0.85rem;
    background: linear-gradient(110deg, #ececea 8%, #f5f4ef 18%, #ececea 33%);
    background-size: 200% 100%;
    border-radius: 999px;
    animation: room-row-shimmer 1.4s linear infinite;
  }

  .name {
    width: 55%;
    margin-bottom: 0.5rem;
  }

  .meta {
    width: 78%;
    height: 0.6rem;
  }

  @keyframes room-row-shimmer {
    to {
      background-position-x: -200%;
    }
  }
</style>
