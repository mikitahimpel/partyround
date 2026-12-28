import { Context, Effect, Layer, Schema } from "effect";
import { and, eq, inArray } from "drizzle-orm";
import { Database, images, type DatabaseError } from "@partyround/server-db";
import { StoredImage } from "@partyround/protocol-images";
import { ImageStorageError } from "@partyround/server-images-contract";

type Row = typeof images.$inferSelect;
type Failure = DatabaseError | ImageStorageError;

export type ImageRecord = StoredImage & { readonly ownerId: string };

const corrupt = (error: unknown) => new ImageStorageError({ message: String(error) });

const decodeRow = ({ ownerId, alt, ...row }: Row) =>
  Schema.decodeUnknownEffect(StoredImage)({ ...row, ...(alt === null ? {} : { alt }) }).pipe(
    Effect.map((image): ImageRecord => ({ ...image, ownerId })),
    Effect.mapError(corrupt),
  );

const toRow = ({ alt, ...image }: ImageRecord): Row => ({ ...image, alt: alt ?? null });

type ImageRepositoryShape = {
  readonly insert: (image: ImageRecord) => Effect.Effect<void, Failure>;
  readonly find: (id: string) => Effect.Effect<ImageRecord | undefined, Failure>;
  readonly ownedIds: (
    ownerId: string,
    ids: ReadonlyArray<string>,
  ) => Effect.Effect<ReadonlyArray<string>, Failure>;
  readonly remove: (id: string, ownerId: string) => Effect.Effect<boolean, Failure>;
};

export class ImageRepository extends Context.Service<ImageRepository, ImageRepositoryShape>()(
  "ImageRepository",
) {
  static readonly layer = Layer.effect(
    ImageRepository,
    Effect.gen(function* () {
      const database = yield* Database;

      const insert = Effect.fn("ImageRepository.insert")(function* (image: ImageRecord) {
        yield* database.use((db) => db.insert(images).values(toRow(image)));
      });

      const find = Effect.fn("ImageRepository.find")(function* (id: string) {
        const rows = yield* database.use((db) => db.select().from(images).where(eq(images.id, id)));
        const [row] = rows;
        return row === undefined ? undefined : yield* decodeRow(row);
      });

      const ownedIds = Effect.fn("ImageRepository.ownedIds")(function* (
        ownerId: string,
        ids: ReadonlyArray<string>,
      ) {
        if (ids.length === 0) return [];
        const rows = yield* database.use((db) =>
          db
            .select({ id: images.id })
            .from(images)
            .where(and(eq(images.ownerId, ownerId), inArray(images.id, [...ids]))),
        );
        return rows.map((row) => row.id);
      });

      const remove = Effect.fn("ImageRepository.remove")(function* (id: string, ownerId: string) {
        const rows = yield* database.use((db) =>
          db
            .delete(images)
            .where(and(eq(images.id, id), eq(images.ownerId, ownerId)))
            .returning({ id: images.id }),
        );
        return rows.length > 0;
      });

      return ImageRepository.of({ insert, find, ownedIds, remove });
    }),
  );
}
