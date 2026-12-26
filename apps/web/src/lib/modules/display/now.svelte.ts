import { createSubscriber } from "svelte/reactivity";

// Timers on a TV are read from across a room; a quarter second keeps whole seconds honest.
const TICK_MS = 250;

export interface Now {
  readonly current: number;
}

export const useNow = (tickMs = TICK_MS): Now => {
  const subscribe = createSubscriber((update) => {
    const interval = setInterval(update, tickMs);
    return () => clearInterval(interval);
  });
  return {
    get current() {
      subscribe();
      return Date.now();
    },
  };
};
