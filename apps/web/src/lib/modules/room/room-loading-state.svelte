<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import * as m from "$lib/paraglide/messages";

  let isSlow = $state(false);
  let slowTimer: ReturnType<typeof setTimeout> | null = null;

  onMount(() => {
    slowTimer = setTimeout(() => {
      isSlow = true;
    }, 5000);
  });

  onDestroy(() => {
    if (slowTimer) clearTimeout(slowTimer);
  });
</script>

<section class="room-loading" role="status" aria-live="polite" aria-busy="true">
  <header class="room-loading__message">
    <span class="room-loading__pulse" aria-hidden="true"></span>
    <div>
      <h2>{isSlow ? m.room_loading_still_connecting() : m.room_loading_stage_title()}</h2>
      <p>{isSlow ? m.room_loading_slow_copy() : m.room_loading_stage_copy()}</p>
    </div>
  </header>

  <div class="room-loading__grid">
    <div class="room-loading__main">
      <div class="room-loading__invite">
        <div class="room-loading__invite-left">
          <span class="room-loading__chip"></span>
          <span class="room-loading__code"></span>
          <span class="room-loading__copy"></span>
        </div>
        <div class="room-loading__invite-right">
          <span class="room-loading__small-line"></span>
          <div class="room-loading__buttons">
            <span></span>
            <span></span>
          </div>
          <span class="room-loading__field"></span>
        </div>
      </div>

      <div class="room-loading__panel">
        <div class="room-loading__panel-head">
          <span class="room-loading__metric"></span>
          <span class="room-loading__pill"></span>
        </div>
        <div class="room-loading__slots">
          <span></span>
          <span></span>
        </div>
        <div class="room-loading__actions">
          <span></span>
          <span></span>
        </div>
      </div>
    </div>

    <aside class="room-loading__rail" aria-hidden="true">
      <span class="room-loading__small-line"></span>
      <span></span>
      <span></span>
      <span></span>
    </aside>
  </div>
</section>

<style>
  .room-loading {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }

  .room-loading__message {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    min-width: 0;
    color: rgba(16, 16, 20, 0.7);
  }

  .room-loading__message h2 {
    margin: 0;
    color: #101014;
    font-size: clamp(1rem, 1.8vw, 1.2rem);
    font-weight: 760;
    line-height: 1.05;
    letter-spacing: 0;
    word-spacing: 0.08em;
  }

  .room-loading__message p {
    margin: 0.18rem 0 0;
    color: rgba(16, 16, 20, 0.56);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.4;
  }

  .room-loading__pulse {
    flex: 0 0 auto;
    width: 0.72rem;
    height: 0.72rem;
    background: #23b7d2;
    border-radius: 999px;
    box-shadow: 0 0 0 0 rgba(35, 183, 210, 0.26);
    animation: room-loading-pulse 1.5s ease-out infinite;
  }

  .room-loading__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.4rem;
  }

  @media (min-width: 1280px) {
    .room-loading__grid {
      grid-template-columns: minmax(0, 1fr) 22rem;
      gap: 1.5rem;
      align-items: start;
    }
  }

  @media (min-width: 1536px) {
    .room-loading__grid {
      grid-template-columns: minmax(0, 56rem) 24rem;
    }
  }

  .room-loading__main {
    display: grid;
    gap: 1.4rem;
    min-width: 0;
  }

  .room-loading__invite,
  .room-loading__panel,
  .room-loading__rail {
    position: relative;
    overflow: hidden;
    border-radius: var(--radius);
  }

  .room-loading__invite {
    display: grid;
    gap: clamp(1rem, 2.8vw, 1.4rem);
    padding: clamp(1.1rem, 3vw, 1.55rem);
    min-height: 13.5rem;
    background:
      radial-gradient(circle at 86% 30%, rgba(245, 215, 92, 0.14), transparent 14rem),
      radial-gradient(circle at 14% 80%, rgba(35, 183, 210, 0.18), transparent 16rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    box-shadow: 0 20px 56px rgba(16, 16, 20, 0.18);
  }

  @media (min-width: 768px) {
    .room-loading__invite {
      grid-template-columns: minmax(0, 1fr) minmax(18rem, 0.72fr);
      padding: clamp(1.35rem, 3vw, 1.85rem);
    }
  }

  @media (min-width: 1280px) {
    .room-loading__invite {
      grid-template-columns: minmax(0, 1fr) minmax(19rem, 0.68fr);
      min-height: 14.5rem;
      padding: 1.7rem 1.9rem;
    }
  }

  .room-loading__invite-left,
  .room-loading__invite-right {
    display: grid;
    align-content: center;
    gap: 0.8rem;
    min-width: 0;
  }

  @media (min-width: 768px) {
    .room-loading__invite-right {
      padding-left: clamp(1rem, 2.4vw, 1.45rem);
      border-left: 1px solid rgba(255, 255, 255, 0.12);
    }
  }

  .room-loading__panel,
  .room-loading__rail {
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.1);
    box-shadow:
      0 28px 80px rgba(16, 16, 20, 0.07),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(22px);
  }

  .room-loading__panel {
    display: grid;
    gap: 1rem;
    padding: 1.4rem;
  }

  .room-loading__panel-head,
  .room-loading__actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
  }

  .room-loading__slots {
    display: grid;
    gap: 0.65rem;
  }

  .room-loading__rail {
    display: none;
    padding: 1.15rem;
  }

  @media (min-width: 1280px) {
    .room-loading__rail {
      display: grid;
      gap: 0.7rem;
    }
  }

  .room-loading__chip,
  .room-loading__code,
  .room-loading__copy,
  .room-loading__small-line,
  .room-loading__buttons span,
  .room-loading__field,
  .room-loading__metric,
  .room-loading__pill,
  .room-loading__slots span,
  .room-loading__actions span,
  .room-loading__rail span {
    position: relative;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.1);
  }

  .room-loading__panel .room-loading__metric,
  .room-loading__panel .room-loading__pill,
  .room-loading__slots span,
  .room-loading__actions span,
  .room-loading__rail span {
    background: rgba(16, 16, 20, 0.08);
  }

  .room-loading__chip {
    width: 8.8rem;
    height: 2rem;
    border-radius: 999px;
  }

  .room-loading__code {
    width: min(100%, 28rem);
    height: clamp(3.1rem, 7vw, 4.3rem);
    border-radius: 0.35rem;
  }

  .room-loading__copy {
    width: min(100%, 22rem);
    height: 1rem;
    border-radius: 999px;
  }

  .room-loading__small-line {
    width: 10rem;
    height: 0.9rem;
    border-radius: 999px;
  }

  .room-loading__buttons {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.55rem;
  }

  @media (min-width: 480px) {
    .room-loading__buttons {
      grid-template-columns: minmax(0, 1fr) minmax(8.5rem, 0.72fr);
    }
  }

  .room-loading__buttons span {
    width: 100%;
    height: 2.9rem;
    border-radius: var(--radius-lg);
  }

  .room-loading__field {
    width: 100%;
    height: 2.55rem;
    border-radius: calc(var(--radius) * 0.72);
  }

  .room-loading__metric {
    width: 8rem;
    height: 2.4rem;
    border-radius: 0.45rem;
  }

  .room-loading__pill {
    width: 8.5rem;
    height: 2rem;
    border-radius: 999px;
  }

  .room-loading__slots span {
    width: 100%;
    height: 3.2rem;
    border-radius: var(--radius-md);
  }

  .room-loading__actions span:first-child {
    width: 11rem;
    height: 3rem;
    border-radius: var(--radius-lg);
  }

  .room-loading__actions span:last-child {
    flex: 1;
    height: 4rem;
    border-radius: var(--radius);
  }

  .room-loading__rail span:not(.room-loading__small-line) {
    height: 3.25rem;
    border-radius: var(--radius-md);
  }

  .room-loading__chip::after,
  .room-loading__code::after,
  .room-loading__copy::after,
  .room-loading__small-line::after,
  .room-loading__buttons span::after,
  .room-loading__field::after,
  .room-loading__metric::after,
  .room-loading__pill::after,
  .room-loading__slots span::after,
  .room-loading__actions span::after,
  .room-loading__rail span::after {
    position: absolute;
    inset: 0;
    content: "";
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.34), transparent);
    transform: translateX(-100%);
    animation: room-loading-shimmer 1.6s ease-in-out infinite;
  }

  @keyframes room-loading-shimmer {
    100% {
      transform: translateX(100%);
    }
  }

  @keyframes room-loading-pulse {
    70% {
      box-shadow: 0 0 0 0.55rem rgba(35, 183, 210, 0);
    }
    100% {
      box-shadow: 0 0 0 0 rgba(35, 183, 210, 0);
    }
  }

  @media (max-width: 640px) {
    .room-loading__invite {
      min-height: 0;
    }

    .room-loading__invite-right {
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
    }

    .room-loading__panel {
      padding: 1.15rem;
    }

    .room-loading__panel-head,
    .room-loading__actions {
      align-items: stretch;
      flex-direction: column;
    }

    .room-loading__metric,
    .room-loading__pill,
    .room-loading__actions span:first-child,
    .room-loading__actions span:last-child {
      width: 100%;
      flex: 0 0 auto;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .room-loading__pulse,
    .room-loading__chip::after,
    .room-loading__code::after,
    .room-loading__copy::after,
    .room-loading__small-line::after,
    .room-loading__buttons span::after,
    .room-loading__field::after,
    .room-loading__metric::after,
    .room-loading__pill::after,
    .room-loading__slots span::after,
    .room-loading__actions span::after,
    .room-loading__rail span::after {
      animation: none;
    }
  }
</style>
