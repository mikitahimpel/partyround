import { describe, expect, it } from "@effect/vitest";

import { faceFrame, fitProp, propShapes } from "./prop-faces.ts";

describe("prop faces", () => {
  it("fits a prop inside a box without stretching it", () => {
    const fitted = fitProp("invite-code-tile", { width: 834, height: 2000 });
    expect(fitted).toEqual({ width: 834, height: 598 });
    const narrow = fitProp("invite-code-tile", { width: 2000, height: 299 });
    expect(narrow).toEqual({ width: 417, height: 299 });
  });

  it("places a face from its centre, in points", () => {
    const face = { centerX: 0.5, centerY: 0.25, width: 0.5, height: 0.1, rotation: 4 };
    expect(faceFrame(face, { width: 400, height: 200 })).toEqual({
      left: 100,
      top: 40,
      width: 200,
      height: 20,
      rotation: 4,
    });
  });

  it("keeps every face inside its prop", () => {
    const faces = Object.values(propShapes).flatMap((shape) => (shape.face ? [shape.face] : []));
    expect(faces.length).toBeGreaterThan(0);
    for (const face of faces) {
      expect(face.centerX - face.width / 2).toBeGreaterThanOrEqual(0);
      expect(face.centerX + face.width / 2).toBeLessThanOrEqual(1);
      expect(face.centerY - face.height / 2).toBeGreaterThanOrEqual(0);
      expect(face.centerY + face.height / 2).toBeLessThanOrEqual(1);
    }
  });
});
