import { validateProductionAuthConfig } from "./production-config.ts";

try {
  const { url } = validateProductionAuthConfig(process.env);
  process.stdout.write(`Production auth configuration is valid for ${url.origin}.\n`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
