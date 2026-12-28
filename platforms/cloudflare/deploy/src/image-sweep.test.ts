import { describe, expect, it } from "vitest";
import { GRACE_PERIOD_MS, describePlan, planSweep, type ImageFacts } from "./image-sweep.ts";

const NOW = Date.parse("2026-12-28T00:00:00Z");
const OLD = NOW - GRACE_PERIOD_MS - 1;
const FRESH = NOW - GRACE_PERIOD_MS + 1;
const ORPHAN_ID = "0f3c1d2e-aaaa-4bbb-8ccc-000000000001";

const image = (overrides: Partial<ImageFacts>): ImageFacts => ({
  id: ORPHAN_ID,
  size: 2048,
  source: "generated",
  createdAt: OLD,
  named: false,
  ownerActive: false,
  ...overrides,
});

describe("planSweep", () => {
  it("removes an old picture that nothing names and whose owner is idle", () => {
    const plan = planSweep([image({})], [], NOW);
    expect(plan.images.map((swept) => swept.id)).toEqual([ORPHAN_ID]);
  });

  it("keeps a named, a fresh and an active owner's picture, and counts why", () => {
    const plan = planSweep(
      [
        image({ id: "named", named: true }),
        image({ id: "fresh", createdAt: FRESH }),
        image({ id: "active", ownerActive: true }),
      ],
      [],
      NOW,
    );
    expect(plan.images).toEqual([]);
    expect(plan.kept).toEqual({ named: 1, "too new": 1, "owner active": 1 });
  });

  it("removes old bytes without a row, but not fresh ones or other keys", () => {
    const objects = [
      { key: "images/stray", size: 10, uploadedAt: OLD },
      { key: "images/uploading", size: 10, uploadedAt: FRESH },
      { key: `images/${ORPHAN_ID}`, size: 10, uploadedAt: OLD },
      { key: "other/file", size: 10, uploadedAt: OLD },
    ];
    const plan = planSweep([image({ named: true })], objects, NOW);
    expect(plan.strayObjects.map((object) => object.key)).toEqual(["images/stray"]);
  });
});

describe("describePlan", () => {
  it("names pictures by a short prefix only", () => {
    const text = describePlan(planSweep([image({})], [], NOW), 1);
    expect(text).toContain("0f3c1d2e…");
    expect(text).not.toContain(ORPHAN_ID);
    expect(text).toContain("To remove: 1 pictures and 0 stray objects (2.0 KiB).");
  });
});
