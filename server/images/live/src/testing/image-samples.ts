import { placeholderPng } from "../image-placeholder";

// Smallest files each sniffer accepts, built byte by byte so tests need no fixtures on disk.
const MIN_FILE_BYTES = 40;

const le16 = (value: number) => [value & 0xff, value >> 8];
const be16 = (value: number) => [value >> 8, value & 0xff];
const le32 = (value: number) => [
  value & 0xff,
  (value >> 8) & 0xff,
  (value >> 16) & 0xff,
  value >>> 24,
];

const padTo = (bytes: ReadonlyArray<number>, length: number) => [
  ...bytes,
  ...Array.from({ length: Math.max(0, length - bytes.length) }, () => 0),
];

export const pngSample = (prompt = "sample") => placeholderPng(prompt);

export const jpegSample = (width = 64, height = 48) => {
  const app0 = [0xff, 0xe0, ...be16(16), ...Array.from("JFIF\0", (c) => c.charCodeAt(0))];
  const app0Body = padTo(app0, 2 + 16);
  const frame = [0xff, 0xc0, ...be16(17), 8, ...be16(height), ...be16(width), 3];
  const frameBody = padTo(frame, 2 + 17);
  const scan = [0xff, 0xda, ...be16(12), ...Array.from({ length: 10 }, () => 0)];
  const entropy = Array.from({ length: 16 }, (_, index) => index + 1);
  return Uint8Array.from([0xff, 0xd8, ...app0Body, ...frameBody, ...scan, ...entropy, 0xff, 0xd9]);
};

export const gifSample = (width = 32, height = 16) => {
  const header = [...Array.from("GIF89a", (c) => c.charCodeAt(0)), ...le16(width), ...le16(height)];
  return Uint8Array.from([...padTo(header, MIN_FILE_BYTES - 1), 0x3b]);
};

export const webpSample = (width = 100, height = 80) => {
  const bits = (width - 1) | ((height - 1) << 14);
  const chunk = [...Array.from("VP8L", (c) => c.charCodeAt(0)), ...le32(12), 0x2f, ...le32(bits)];
  const body = padTo([...Array.from("WEBP", (c) => c.charCodeAt(0)), ...chunk], MIN_FILE_BYTES - 8);
  return Uint8Array.from([
    ...Array.from("RIFF", (c) => c.charCodeAt(0)),
    ...le32(body.length),
    ...body,
  ]);
};
