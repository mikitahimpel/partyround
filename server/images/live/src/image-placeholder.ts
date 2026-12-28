import { Crc32 } from "effect/encoding";

// Without an image model (local dev, tests) a prompt still yields a real PNG, the same one every
// time: a calm two-tone diagonal blend whose hues come from the prompt.
const WIDTH = 320;
const HEIGHT = 240;
const BYTES_PER_PIXEL = 3;
const HUE_SPREAD = 40;
const SATURATION = 0.35;
const LIGHTNESS = 0.55;
// Deflate "stored" blocks hold at most this many bytes each.
const STORED_BLOCK_MAX = 65_535;
const ADLER_MODULUS = 65_521;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const BIT_DEPTH = 8;
const COLOR_TYPE_RGB = 2;

const adler32 = (bytes: Uint8Array) => {
  let low = 1;
  let high = 0;
  for (const byte of bytes) {
    low = (low + byte) % ADLER_MODULUS;
    high = (high + low) % ADLER_MODULUS;
  }
  return ((high << 16) | low) >>> 0;
};

const uint32 = (value: number) => [
  value >>> 24,
  (value >>> 16) & 0xff,
  (value >>> 8) & 0xff,
  value & 0xff,
];

const concat = (parts: ReadonlyArray<Uint8Array>) => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

const chunk = (type: string, data: Uint8Array) => {
  const typed = concat([new TextEncoder().encode(type), data]);
  return concat([
    Uint8Array.from(uint32(data.length)),
    typed,
    Uint8Array.from(uint32(Crc32.compute(typed))),
  ]);
};

// A zlib stream of uncompressed deflate blocks: larger than compressed, but needs no codec.
const zlibStored = (raw: Uint8Array) => {
  const blocks: Array<Uint8Array> = [Uint8Array.from([0x78, 0x01])];
  for (let offset = 0; offset < raw.length; offset += STORED_BLOCK_MAX) {
    const block = raw.subarray(offset, offset + STORED_BLOCK_MAX);
    const final = offset + STORED_BLOCK_MAX >= raw.length ? 1 : 0;
    const length = block.length;
    const header = [final, length & 0xff, length >>> 8, ~length & 0xff, (~length >>> 8) & 0xff];
    blocks.push(Uint8Array.from(header), block);
  }
  blocks.push(Uint8Array.from(uint32(adler32(raw))));
  return concat(blocks);
};

const hashOf = (text: string) => {
  let hash = 0;
  for (const char of text) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  return Math.abs(hash);
};

type Rgb = readonly [number, number, number];

const hslToRgb = (hue: number): Rgb => {
  const chroma = (1 - Math.abs(2 * LIGHTNESS - 1)) * SATURATION;
  const section = hue / 60;
  const second = chroma * (1 - Math.abs((section % 2) - 1));
  const base = LIGHTNESS - chroma / 2;
  const table: ReadonlyArray<Rgb> = [
    [chroma, second, 0],
    [second, chroma, 0],
    [0, chroma, second],
    [0, second, chroma],
    [second, 0, chroma],
    [chroma, 0, second],
  ];
  const [red, green, blue] = table[Math.floor(section) % 6]!;
  return [red, green, blue].map((channel) => Math.round((channel + base) * 255)) as unknown as Rgb;
};

const pixels = (from: Rgb, to: Rgb) => {
  const rowBytes = 1 + WIDTH * BYTES_PER_PIXEL;
  const raw = new Uint8Array(rowBytes * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const mix = (x / WIDTH + y / HEIGHT) / 2;
      const offset = y * rowBytes + 1 + x * BYTES_PER_PIXEL;
      for (let channel = 0; channel < BYTES_PER_PIXEL; channel++) {
        raw[offset + channel] = Math.round(from[channel]! * (1 - mix) + to[channel]! * mix);
      }
    }
  }
  return raw;
};

export const PLACEHOLDER_SIZE = { width: WIDTH, height: HEIGHT } as const;

/** A deterministic PNG for a prompt, used when no image model is configured. */
export const placeholderPng = (prompt: string): Uint8Array => {
  const hue = hashOf(prompt) % 360;
  const raw = pixels(hslToRgb(hue), hslToRgb((hue + HUE_SPREAD) % 360));
  const header = Uint8Array.from([
    ...uint32(WIDTH),
    ...uint32(HEIGHT),
    BIT_DEPTH,
    COLOR_TYPE_RGB,
    0,
    0,
    0,
  ]);
  return concat([
    Uint8Array.from(PNG_SIGNATURE),
    chunk("IHDR", header),
    chunk("IDAT", zlibStored(raw)),
    chunk("IEND", new Uint8Array()),
  ]);
};
