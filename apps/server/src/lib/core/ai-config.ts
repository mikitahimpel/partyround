import type { Env } from "../../worker";
import type { AiModelConfig } from "../modules/game";

export function getAiConfig(env: Env): AiModelConfig | null {
  if (env.GOOGLE_AI_API_KEY) {
    return { provider: "google", apiKey: env.GOOGLE_AI_API_KEY };
  }
  if (!env.ANTHROPIC_API_KEY) {
    return null;
  }
  return { provider: "anthropic", apiKey: env.ANTHROPIC_API_KEY };
}
