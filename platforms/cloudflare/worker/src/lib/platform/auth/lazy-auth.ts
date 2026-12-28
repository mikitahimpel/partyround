// better-auth starts initialising the moment it is created: the OAuth provider's `init` reads and
// seeds its resources in D1. On Workers that I/O belongs to the request running at that moment,
// and a request's pending I/O is dropped when it ends. An instance created while building the
// Worker's layers, during a request that never waits for better-auth (a 404, a public
// endpoint), therefore never finishes initialising, and every later request in that isolate that
// awaits it hangs with no CPU used. So the instance is created by the first request that needs
// it, and replaced when it is not ready in time: the request that created it may have been
// cancelled while it was starting.

/** How long a request waits for an instance another request started before making its own. */
export const AUTH_INIT_TIMEOUT_MS = 3_000;

type Initialising = { readonly $context: Promise<unknown> };

const READY = Symbol("ready");
const STALLED = Symbol("stalled");

const settledWithin = (pending: Promise<unknown>, timeoutMs: number) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stalled = new Promise<typeof STALLED>((resolve) => {
    timer = setTimeout(() => resolve(STALLED), timeoutMs);
  });
  const ready = pending.then(() => READY);
  return Promise.race([ready, stalled]).finally(() => clearTimeout(timer));
};

/**
 * Returns the instance once its initialisation has finished, creating it on first use and
 * again whenever a creation fails or stalls.
 */
export const makeLazyInstance = <A extends Initialising>(
  create: () => A,
  timeoutMs = AUTH_INIT_TIMEOUT_MS,
) => {
  let current: A | undefined;
  let ready = false;

  const replace = () => {
    current = create();
    ready = false;
    return current;
  };

  return async (): Promise<A> => {
    if (current && ready) return current;
    const instance = current ?? replace();
    try {
      const outcome = await settledWithin(instance.$context, timeoutMs);
      if (outcome === READY) {
        if (current === instance) ready = true;
        return instance;
      }
    } catch (error) {
      if (current === instance) current = undefined;
      throw error;
    }
    const fresh = current === instance ? replace() : (current ?? replace());
    await fresh.$context;
    if (current === fresh) ready = true;
    return fresh;
  };
};
