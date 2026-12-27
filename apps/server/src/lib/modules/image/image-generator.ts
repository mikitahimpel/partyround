import { Context, Duration, Effect, Layer, Redacted, Schema } from "effect";
import { Base64 } from "effect/encoding";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { ImageGenerationError } from "./image-errors";
import { placeholderPng } from "./image-placeholder";

export interface GeneratedImage {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

type ImageGeneratorShape = {
  readonly generate: (prompt: string) => Effect.Effect<GeneratedImage, ImageGenerationError>;
};

export type ImageModelConfig = {
  readonly apiKey: Redacted.Redacted<string>;
  readonly model: string;
};

// Nano Banana 2, listed as stable in the Gemini API models page (checked December 2026).
export const DEFAULT_IMAGE_MODEL = "gemini-3.1-flash-image";
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
// Cards and the TV stage are landscape; 1K is the model's default size and well under 5 MB.
const ASPECT_RATIO = "4:3";
const IMAGE_SIZE = "1K";
const GENERATION_TIMEOUT = Duration.seconds(60);
// Pictures stand beside the item's own text, and a Who Am I portrait must not spell the answer.
const STYLE_GUIDANCE =
  "A clear, well-lit picture for a party game card. No text, letters, captions or watermarks.";

const InlineData = Schema.Struct({ mimeType: Schema.String, data: Schema.String });
const Part = Schema.Struct({
  inlineData: Schema.optional(InlineData),
  thought: Schema.optional(Schema.Boolean),
});
const GenerateContentResponse = Schema.Struct({
  candidates: Schema.optional(
    Schema.Array(
      Schema.Struct({ content: Schema.optional(Schema.Struct({ parts: Schema.Array(Part) })) }),
    ),
  ),
});
type GenerateContentResponse = typeof GenerateContentResponse.Type;

const failed = (message: string) => new ImageGenerationError({ message });

const requestBody = (prompt: string) => ({
  contents: [{ parts: [{ text: `${prompt}\n\n${STYLE_GUIDANCE}` }] }],
  generationConfig: {
    responseModalities: ["TEXT", "IMAGE"],
    imageConfig: { aspectRatio: ASPECT_RATIO, imageSize: IMAGE_SIZE },
  },
});

// The model may think aloud in text parts first; the picture is the first non-thought image.
const firstImage = (response: GenerateContentResponse) =>
  (response.candidates ?? [])
    .flatMap((candidate) => candidate.content?.parts ?? [])
    .find((part) => part.inlineData !== undefined && part.thought !== true)?.inlineData;

const decodeImage = (response: GenerateContentResponse) =>
  Effect.gen(function* () {
    const image = firstImage(response);
    if (image === undefined) return yield* failed("The image model returned no picture");
    const bytes = yield* Effect.fromResult(Base64.decode(image.data)).pipe(
      Effect.mapError(() => failed("The image model returned unreadable bytes")),
    );
    return { bytes, contentType: image.mimeType };
  });

const makeGemini = (config: ImageModelConfig) =>
  Effect.gen(function* () {
    const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
    const url = `${GEMINI_API_URL}/${config.model}:generateContent`;

    const generate = Effect.fn("ImageGenerator.generate")(function* (prompt: string) {
      const request = HttpClientRequest.post(url).pipe(
        HttpClientRequest.setHeader("x-goog-api-key", Redacted.value(config.apiKey)),
        HttpClientRequest.bodyJsonUnsafe(requestBody(prompt)),
      );
      const response = yield* client.execute(request).pipe(
        Effect.flatMap((ok) => ok.json),
        Effect.flatMap(Schema.decodeUnknownEffect(GenerateContentResponse)),
        Effect.timeout(GENERATION_TIMEOUT),
        Effect.mapError((error) => failed(`The image model failed: ${error.message}`)),
      );
      return yield* decodeImage(response);
    });

    return ImageGenerator.of({ generate });
  });

/** Draws a picture for a prompt: Gemini when a Google AI key is set, a placeholder otherwise. */
export class ImageGenerator extends Context.Service<ImageGenerator, ImageGeneratorShape>()(
  "ImageGenerator",
) {
  static readonly gemini = (config: ImageModelConfig) =>
    Layer.effect(ImageGenerator, makeGemini(config)).pipe(Layer.provide(FetchHttpClient.layer));

  static readonly placeholder = Layer.succeed(
    ImageGenerator,
    ImageGenerator.of({
      generate: (prompt) =>
        Effect.succeed({ bytes: placeholderPng(prompt), contentType: "image/png" }),
    }),
  );
}
