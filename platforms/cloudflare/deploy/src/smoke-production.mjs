import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseProductionHttpsUrl } from "./production-config.ts";

const REQUIRED_HEADERS = {
  "content-security-policy": ["frame-ancestors 'none'"],
  "referrer-policy": ["strict-origin-when-cross-origin"],
  "permissions-policy": ["camera=()", "microphone=()"],
  "x-content-type-options": ["nosniff"],
  "strict-transport-security": ["max-age="],
};

export const validateSmokeResponse = (response) => {
  const errors = [];
  if (response.status < 200 || response.status >= 300) {
    errors.push(`home page returned HTTP ${response.status}`);
  }

  for (const [name, requiredValues] of Object.entries(REQUIRED_HEADERS)) {
    const value = response.headers.get(name);
    if (!value) {
      errors.push(`missing ${name}`);
      continue;
    }
    for (const requiredValue of requiredValues) {
      if (!value.toLowerCase().includes(requiredValue.toLowerCase())) {
        errors.push(`${name} is missing ${requiredValue}`);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Production smoke check failed:\n- ${errors.join("\n- ")}`);
  }
};

const delay = (milliseconds) =>
  new Promise((resolvePromise) => setTimeout(resolvePromise, milliseconds));

const main = async () => {
  const configuredUrl = process.env.PRODUCTION_WEB_URL || process.env.BETTER_AUTH_URL;
  const url = parseProductionHttpsUrl(configuredUrl, "PRODUCTION_WEB_URL or BETTER_AUTH_URL");
  const target = new URL("/", url.origin);
  target.searchParams.set("deploy-smoke", process.env.GITHUB_SHA || Date.now().toString());

  let lastError;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(target, {
        headers: { "cache-control": "no-cache", "user-agent": "partyround-deploy-smoke/1" },
        redirect: "follow",
        signal: AbortSignal.timeout(10_000),
      });
      validateSmokeResponse(response);
      await response.body?.cancel();
      process.stdout.write(`Production smoke check passed at ${response.url}.\n`);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < 4) await delay(2 ** (attempt - 1) * 1_000);
    }
  }

  const detail = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`Production origin ${target.origin} was not healthy after deployment: ${detail}`);
};

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
