export type ProductionAuthConfig = {
  readonly BETTER_AUTH_SECRET?: string;
  readonly BETTER_AUTH_URL?: string;
};

const MINIMUM_AUTH_SECRET_LENGTH = 32;

const isLocalHostname = (hostname: string): boolean => {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "0.0.0.0"
  );
};

export const parseProductionHttpsUrl = (value: string | undefined, name: string): URL => {
  if (!value?.trim()) {
    throw new Error(`${name} is required`);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be an absolute URL`);
  }

  if (url.protocol !== "https:") {
    throw new Error(`${name} must use https`);
  }
  if (isLocalHostname(url.hostname)) {
    throw new Error(`${name} must not use a localhost or loopback host in production`);
  }
  if (url.username || url.password) {
    throw new Error(`${name} must not contain credentials`);
  }
  if (url.search || url.hash) {
    throw new Error(`${name} must not contain a query string or fragment`);
  }

  return url;
};

export const validateProductionAuthConfig = (
  env: ProductionAuthConfig,
): { readonly secret: string; readonly url: URL } => {
  const errors: string[] = [];
  const secret = env.BETTER_AUTH_SECRET;

  if (!secret) {
    errors.push("BETTER_AUTH_SECRET is required");
  } else {
    if (secret !== secret.trim()) {
      errors.push("BETTER_AUTH_SECRET must not have leading or trailing whitespace");
    }
    if (secret.length < MINIMUM_AUTH_SECRET_LENGTH) {
      errors.push(
        `BETTER_AUTH_SECRET must contain at least ${MINIMUM_AUTH_SECRET_LENGTH} characters`,
      );
    }
    if (/^(.)\1+$/.test(secret) || /^(change|replace)[-_ ]?me/i.test(secret)) {
      errors.push("BETTER_AUTH_SECRET must not be a placeholder value");
    }
  }

  let url: URL | undefined;
  try {
    url = parseProductionHttpsUrl(env.BETTER_AUTH_URL, "BETTER_AUTH_URL");
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "BETTER_AUTH_URL is invalid");
  }

  if (errors.length > 0 || !secret || !url) {
    throw new Error(`Invalid production configuration:\n- ${errors.join("\n- ")}`);
  }

  return { secret, url };
};
