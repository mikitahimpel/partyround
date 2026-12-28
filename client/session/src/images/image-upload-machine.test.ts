import { Option } from "effect";
import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES } from "@partyround/protocol-images";
import { precheckImage, uploadUrl } from "./image-upload";
import { transitionUpload } from "./image-upload-machine";
import { UploadEvent, UploadFailure, UploadState } from "./image-upload-state";

const image = {
  id: "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f",
  contentType: "image/png",
  size: 10,
  width: 1,
  height: 1,
  source: "upload",
  createdAt: 0,
} as const;

const run = (events: ReadonlyArray<UploadEvent>) =>
  events.reduce(transitionUpload, UploadState.Idle() as UploadState);

describe("upload machine", () => {
  it("climbs from 0 to done and returns to idle", () => {
    const halfway = run([UploadEvent.Started(), UploadEvent.Progressed({ progress: 0.5 })]);
    expect(halfway).toEqual(UploadState.Uploading({ progress: 0.5 }));
    expect(transitionUpload(halfway, UploadEvent.Stored({ image }))).toEqual(UploadState.Idle());
  });

  it("never moves progress backwards or past the end", () => {
    const state = run([
      UploadEvent.Started(),
      UploadEvent.Progressed({ progress: 0.8 }),
      UploadEvent.Progressed({ progress: 0.3 }),
    ]);
    expect(state).toEqual(UploadState.Uploading({ progress: 0.8 }));
    const over = transitionUpload(state, UploadEvent.Progressed({ progress: 4 }));
    expect(over).toEqual(UploadState.Uploading({ progress: 1 }));
  });

  it("keeps a failure until it is dismissed or a new upload starts", () => {
    const failed = run([
      UploadEvent.Started(),
      UploadEvent.Failed({ reason: UploadFailure.Offline() }),
    ]);
    expect(UploadState.$is("Failed")(failed)).toBe(true);
    expect(transitionUpload(failed, UploadEvent.Progressed({ progress: 0.5 }))).toBe(failed);
    expect(transitionUpload(failed, UploadEvent.Dismissed())).toEqual(UploadState.Idle());
    const retry = transitionUpload(failed, UploadEvent.Started());
    expect(retry).toEqual(UploadState.Uploading({ progress: 0 }));
  });

  it("shows drawing while a picture is generated", () => {
    expect(run([UploadEvent.DrawStarted()])).toEqual(UploadState.Drawing());
  });
});

describe("precheckImage", () => {
  it("refuses other types and files over 5 MB before sending", () => {
    expect(precheckImage({ type: "image/png", size: 100 })).toEqual(Option.none());
    expect(precheckImage({ type: "image/svg+xml", size: 100 })).toEqual(
      Option.some(UploadFailure.WrongType()),
    );
    expect(precheckImage({ type: "image/jpeg", size: MAX_IMAGE_BYTES + 1 })).toEqual(
      Option.some(UploadFailure.TooLarge()),
    );
  });

  it("sends alt text in the query only when there is some", () => {
    const config = { apiUrl: "https://party.test/api" };
    expect(uploadUrl(config, "A fox & a hen")).toBe(
      "https://party.test/api/images?alt=A%20fox%20%26%20a%20hen",
    );
    expect(uploadUrl(config, "  ")).toBe("https://party.test/api/images");
  });
});
