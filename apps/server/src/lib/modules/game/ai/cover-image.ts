import { Context, Effect, Layer } from "effect";
import { AiGenerationError } from "../game-errors";

export class CoverImageService extends Context.Tag("CoverImageService")<
  CoverImageService,
  {
    readonly generate: (prompt: string) => Effect.Effect<string, AiGenerationError>;
  }
>() {}

/**
 * Generates a deterministic gradient SVG data URL based on the prompt.
 * This is a placeholder; real image API integration will replace it.
 */
const generateGradientSvg = (prompt: string): string => {
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = (hash << 5) - hash + prompt.charCodeAt(i);
    hash = hash & hash;
  }

  const hue1 = Math.abs(hash % 360);
  const hue2 = (hue1 + 60 + Math.abs((hash >> 8) % 120)) % 360;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:hsl(${hue1},70%,50%)" />
      <stop offset="100%" style="stop-color:hsl(${hue2},70%,40%)" />
    </linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#g)" />
  <text x="200" y="150" text-anchor="middle" dominant-baseline="middle"
        font-family="sans-serif" font-size="18" fill="white" opacity="0.8">
    ${escapeXml(prompt.slice(0, 40))}
  </text>
</svg>`;

  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const escapeXml = (str: string): string =>
  str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const makeCoverImageLayer = (apiKey: string, imagesBucket: R2Bucket) =>
  Layer.succeed(CoverImageService, {
    generate: (prompt: string) =>
      Effect.tryPromise({
        try: async () => {
          // Placeholder: generate gradient SVG and store in R2
          const dataUrl = generateGradientSvg(prompt);

          const key = `covers/${crypto.randomUUID()}.svg`;
          const svgContent = atob(dataUrl.split(",")[1]!);

          await imagesBucket.put(key, svgContent, {
            httpMetadata: { contentType: "image/svg+xml" },
          });

          // Return the R2 key; the consumer maps it to a public URL
          return key;
        },
        catch: (e) => new AiGenerationError({ message: String(e), attempt: 1 }),
      }),
  });
