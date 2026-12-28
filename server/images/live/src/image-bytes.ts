import { Result } from "effect";
import { MAX_IMAGE_BYTES, type ImageContentType } from "@partyround/protocol-images";

// Past 8K a picture adds nothing on a TV and costs the phones memory to decode.
export const MAX_IMAGE_DIMENSION = 8192;

export interface ImageFacts {
  readonly contentType: ImageContentType;
  readonly width: number;
  readonly height: number;
}

type Sniff = Result.Result<ImageFacts, string>;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_CHUNK_OVERHEAD = 12;
const GIF_TRAILER = 0x3b;
const JPEG_MARKER = 0xff;
const JPEG_START_OF_SCAN = 0xda;
const JPEG_END = [0xff, 0xd9];
// SOF0–SOF15 carry the frame size, except DHT (C4), JPG (C8) and DAC (CC).
const JPEG_FRAME_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);
const RIFF_HEADER_BYTES = 8;
const WEBP_LOSSLESS_SIGNATURE = 0x2f;
const FOURTEEN_BITS = 0x3fff;

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length));

const startsWith = (bytes: Uint8Array, prefix: ReadonlyArray<number>) =>
  prefix.every((byte, index) => bytes[index] === byte);

const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

const facts = (contentType: ImageContentType, width: number, height: number): Sniff =>
  Result.succeed({ contentType, width, height });

// Every chunk must fit, and the file must end exactly with IEND: a cut or padded file fails.
const sniffPng = (bytes: Uint8Array): Sniff => {
  const data = view(bytes);
  let offset = PNG_SIGNATURE.length;
  let size: { width: number; height: number } | undefined;
  while (offset + PNG_CHUNK_OVERHEAD <= bytes.length) {
    const length = data.getUint32(offset);
    const type = ascii(bytes, offset + 4, 4);
    if (size === undefined && type !== "IHDR") return Result.fail("PNG does not start with IHDR");
    if (type === "IHDR")
      size = { width: data.getUint32(offset + 8), height: data.getUint32(offset + 12) };
    offset += PNG_CHUNK_OVERHEAD + length;
    if (type === "IEND") break;
  }
  if (size === undefined || offset !== bytes.length) return Result.fail("PNG is cut or padded");
  return facts("image/png", size.width, size.height);
};

const endsWith = (bytes: Uint8Array, suffix: ReadonlyArray<number>) =>
  suffix.every((byte, index) => bytes[bytes.length - suffix.length + index] === byte);

// Segments are walked up to the scan; the scan data runs to the closing EOI marker.
const sniffJpeg = (bytes: Uint8Array): Sniff => {
  const data = view(bytes);
  let offset = 2;
  let size: { width: number; height: number } | undefined;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== JPEG_MARKER) return Result.fail("JPEG segment is broken");
    const marker = bytes[offset + 1]!;
    const length = data.getUint16(offset + 2);
    if (JPEG_FRAME_MARKERS.has(marker) && offset + 9 <= bytes.length) {
      size = { height: data.getUint16(offset + 5), width: data.getUint16(offset + 7) };
    }
    if (marker === JPEG_START_OF_SCAN) break;
    offset += 2 + length;
  }
  if (size === undefined) return Result.fail("JPEG has no frame size");
  if (!endsWith(bytes, JPEG_END)) return Result.fail("JPEG is cut short");
  return facts("image/jpeg", size.width, size.height);
};

const sniffGif = (bytes: Uint8Array): Sniff => {
  const data = view(bytes);
  if (bytes[bytes.length - 1] !== GIF_TRAILER) return Result.fail("GIF is cut short");
  return facts("image/gif", data.getUint16(6, true), data.getUint16(8, true));
};

const webpSize = (bytes: Uint8Array): { width: number; height: number } | undefined => {
  const data = view(bytes);
  const chunk = ascii(bytes, 12, 4);
  if (chunk === "VP8 ") {
    return {
      width: data.getUint16(26, true) & FOURTEEN_BITS,
      height: data.getUint16(28, true) & FOURTEEN_BITS,
    };
  }
  if (chunk === "VP8L" && bytes[20] === WEBP_LOSSLESS_SIGNATURE) {
    const bits = data.getUint32(21, true);
    return { width: (bits & FOURTEEN_BITS) + 1, height: ((bits >> 14) & FOURTEEN_BITS) + 1 };
  }
  if (chunk === "VP8X") {
    const width = (data.getUint32(24, true) & 0xffffff) + 1;
    const height = (data.getUint32(27, true) & 0xffffff) + 1;
    return { width, height };
  }
  return undefined;
};

// The RIFF header states the file's length; a cut or padded file does not match it.
const sniffWebp = (bytes: Uint8Array): Sniff => {
  const declared = view(bytes).getUint32(4, true) + RIFF_HEADER_BYTES;
  if (declared !== bytes.length) return Result.fail("WebP is cut or padded");
  const size = webpSize(bytes);
  if (size === undefined) return Result.fail("WebP has an unknown encoding");
  return facts("image/webp", size.width, size.height);
};

const MIN_SNIFF_BYTES = 32;

const sniffFormat = (bytes: Uint8Array): Sniff => {
  if (bytes.length < MIN_SNIFF_BYTES) return Result.fail("The file is too small to be a picture");
  if (startsWith(bytes, PNG_SIGNATURE)) return sniffPng(bytes);
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return sniffJpeg(bytes);
  if (ascii(bytes, 0, 6) === "GIF87a" || ascii(bytes, 0, 6) === "GIF89a") return sniffGif(bytes);
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return sniffWebp(bytes);
  return Result.fail("Pictures must be PNG, JPEG, WebP or GIF");
};

const isSensibleSize = ({ width, height }: ImageFacts) =>
  width > 0 && height > 0 && width <= MAX_IMAGE_DIMENSION && height <= MAX_IMAGE_DIMENSION;

/**
 * Reads what a file really is from its bytes, walking its structure to the end, and refuses a
 * file whose bytes disagree with the type it was sent as.
 */
export const inspectImage = (bytes: Uint8Array, declaredType: string | undefined): Sniff => {
  if (bytes.length > MAX_IMAGE_BYTES) return Result.fail("Pictures can be at most 5 MB");
  const sniffed = sniffFormat(bytes);
  if (Result.isFailure(sniffed)) return sniffed;
  const image = sniffed.success;
  if (declaredType !== undefined && declaredType !== image.contentType) {
    return Result.fail(`The file is ${image.contentType}, not ${declaredType}`);
  }
  if (!isSensibleSize(image)) {
    return Result.fail(`Pictures can be at most ${MAX_IMAGE_DIMENSION} pixels on a side`);
  }
  return Result.succeed(image);
};
