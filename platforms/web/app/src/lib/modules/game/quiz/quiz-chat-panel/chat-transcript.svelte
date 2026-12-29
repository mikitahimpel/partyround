<script lang="ts">
  import * as m from "$lib/paraglide/messages";

  type ChatTurn = { role: "user" | "assistant"; content: string };

  type Props = {
    turns: ReadonlyArray<ChatTurn>;
    isThinking: boolean;
  };
  let { turns, isThinking }: Props = $props();
</script>

<ol class="chat-transcript">
  {#each turns as turn, index (index)}
    <li class="chat-transcript__turn chat-transcript__turn--{turn.role}">
      <div class="chat-transcript__bubble">{turn.content}</div>
    </li>
  {/each}
  {#if isThinking}
    <li class="chat-transcript__turn chat-transcript__turn--assistant">
      <div class="chat-transcript__bubble chat-transcript__bubble--typing">
        <span class="chat-transcript__dot"></span>
        <span class="chat-transcript__dot"></span>
        <span class="chat-transcript__dot"></span>
        <span class="chat-transcript__typing-label">{m.game_quiz_chat_thinking()}</span>
      </div>
    </li>
  {/if}
</ol>

<style>
  .chat-transcript {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .chat-transcript__turn {
    display: flex;
  }

  .chat-transcript__turn--user {
    justify-content: flex-end;
  }

  .chat-transcript__bubble {
    max-width: min(85%, 30rem);
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
    animation: chat-transcript-in var(--duration-base) var(--ease-out);
  }

  .chat-transcript__turn--user .chat-transcript__bubble {
    color: var(--color-primary-foreground);
    background: var(--color-primary);
  }

  .chat-transcript__bubble--typing {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }

  .chat-transcript__dot {
    width: var(--space-1_5);
    height: var(--space-1_5);
    background: var(--color-foreground-subtle);
    border-radius: var(--pill-radius);
    animation: chat-transcript-dot 1.1s ease-in-out infinite;
  }

  .chat-transcript__dot:nth-child(2) {
    animation-delay: 0.15s;
  }

  .chat-transcript__dot:nth-child(3) {
    animation-delay: 0.3s;
  }

  .chat-transcript__typing-label {
    margin-left: var(--space-1_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  @keyframes chat-transcript-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }

  @keyframes chat-transcript-dot {
    0%,
    80%,
    100% {
      opacity: 0.35;
    }
    40% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .chat-transcript__dot {
      animation: none;
    }
  }
</style>
