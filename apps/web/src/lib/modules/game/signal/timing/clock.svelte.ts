import { createSubscriber } from "svelte/reactivity";

// Four ticks a second keep a whole-second readout within a quarter second of the server deadline.
const TICK_MS = 250;
const MS_PER_SECOND = 1000;

export class Clock {
  readonly #subscribe = createSubscriber((update) => {
    const timer = setInterval(update, TICK_MS);
    return () => clearInterval(timer);
  });

  get now() {
    this.#subscribe();
    return Date.now();
  }
}

export const msLeft = (deadline: number, now: number) => Math.max(0, deadline - now);

export const secondsLeft = (deadline: number, now: number) =>
  Math.ceil(msLeft(deadline, now) / MS_PER_SECOND);
