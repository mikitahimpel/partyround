// Which stored pictures nothing names any more. The rules live here, apart from the Cloudflare
// calls, so they can be read and tested on their own; docs/operations.md explains them.

/** How long a picture waits before it can be swept, whatever names it. */
export const GRACE_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

/** The R2 key prefix server/images/live/src/image-store.ts stores picture bytes under. */
export const IMAGE_KEY_PREFIX = "images/";

/** An `images` row, with what the database says about the places that may name it. */
export interface ImageFacts {
  readonly id: string;
  readonly size: number;
  readonly source: string;
  readonly createdAt: number;
  /** A pack, room, game night or user row mentions the id. */
  readonly named: boolean;
  /** Its owner edited a pack or used a room inside the grace period. */
  readonly ownerActive: boolean;
}

export interface StoredObject {
  readonly key: string;
  readonly size: number;
  readonly uploadedAt: number;
}

export type KeepReason = "named" | "too new" | "owner active";

export interface SweepPlan {
  readonly images: ReadonlyArray<ImageFacts>;
  /** Bytes in R2 with no `images` row: an upload whose row was never written, or a lost delete. */
  readonly strayObjects: ReadonlyArray<StoredObject>;
  readonly kept: Readonly<Record<KeepReason, number>>;
}

export const imageKey = (id: string) => `${IMAGE_KEY_PREFIX}${id}`;

// A room copies its pack's content, image ids included, into Durable Object storage that this
// sweep cannot read. That copy lives until the room has been idle for a day, so a picture is kept
// while its owner has touched a pack or a room within the grace period: a pack deleted or edited
// since may still be playing.
const keepReason = (image: ImageFacts, cutoff: number): KeepReason | undefined => {
  if (image.named) return "named";
  if (image.createdAt > cutoff) return "too new";
  if (image.ownerActive) return "owner active";
  return undefined;
};

const strayObjectsOf = (
  objects: ReadonlyArray<StoredObject>,
  rowIds: ReadonlySet<string>,
  cutoff: number,
) =>
  objects.filter((object) => {
    const isPicture = object.key.startsWith(IMAGE_KEY_PREFIX);
    const id = object.key.slice(IMAGE_KEY_PREFIX.length);
    // The bytes are written before the row, so a fresh object may still be getting its row.
    return isPicture && !rowIds.has(id) && object.uploadedAt <= cutoff;
  });

/** Everything that may go, given the database facts and the bucket listing at `now`. */
export const planSweep = (
  images: ReadonlyArray<ImageFacts>,
  objects: ReadonlyArray<StoredObject>,
  now: number,
): SweepPlan => {
  const cutoff = now - GRACE_PERIOD_MS;
  const kept: Record<KeepReason, number> = { named: 0, "too new": 0, "owner active": 0 };
  const swept: Array<ImageFacts> = [];
  for (const image of images) {
    const reason = keepReason(image, cutoff);
    if (reason === undefined) swept.push(image);
    else kept[reason] += 1;
  }
  const rowIds = new Set(images.map((image) => image.id));
  return { images: swept, strayObjects: strayObjectsOf(objects, rowIds, cutoff), kept };
};

const SHORT_ID_LENGTH = 8;
const BYTES_PER_KIB = 1024;

const kib = (bytes: number) => `${(bytes / BYTES_PER_KIB).toFixed(1)} KiB`;
const day = (millis: number) => new Date(millis).toISOString().slice(0, 10);

// Actions logs of a public repository are public: name pictures by a short prefix only, never by
// the full id that would fetch them, and never by owner.
const imageLine = (image: ImageFacts) =>
  `- ${image.id.slice(0, SHORT_ID_LENGTH)}… ${image.source}, ${kib(image.size)}, ` +
  `stored ${day(image.createdAt)}`;

const objectLine = (object: StoredObject) =>
  `- ${object.key.slice(0, IMAGE_KEY_PREFIX.length + SHORT_ID_LENGTH)}… ${kib(object.size)}, ` +
  `uploaded ${day(object.uploadedAt)}`;

/** The plan as Markdown for the job summary. */
export const describePlan = (plan: SweepPlan, total: number) => {
  const bytes =
    plan.images.reduce((sum, image) => sum + image.size, 0) +
    plan.strayObjects.reduce((sum, object) => sum + object.size, 0);
  return [
    `Pictures stored: ${total}.`,
    `To remove: ${plan.images.length} pictures and ${plan.strayObjects.length} stray objects ` +
      `(${kib(bytes)}).`,
    `Kept: ${plan.kept.named} named, ${plan.kept["too new"]} newer than the grace period, ` +
      `${plan.kept["owner active"]} whose owner was active in it.`,
    ...plan.images.map(imageLine),
    ...plan.strayObjects.map(objectLine),
  ].join("\n");
};
