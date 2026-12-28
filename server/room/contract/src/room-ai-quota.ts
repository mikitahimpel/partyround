export type AiQuotaState = { readonly count: number; readonly resetAt: number };

export type AiQuotaDecision =
  | { readonly allowed: true; readonly state: AiQuotaState }
  | { readonly allowed: false; readonly retryAfterSeconds: number; readonly state: AiQuotaState };

export const consumeQuota = (
  current: AiQuotaState | undefined,
  config: { readonly limit: number; readonly windowMs: number },
  now: number,
): AiQuotaDecision => {
  const state =
    !current || current.resetAt <= now ? { count: 0, resetAt: now + config.windowMs } : current;

  if (state.count >= config.limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((state.resetAt - now) / 1000)),
      state,
    };
  }

  return {
    allowed: true,
    state: { count: state.count + 1, resetAt: state.resetAt },
  };
};
