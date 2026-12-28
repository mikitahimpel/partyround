import { UploadEvent, UploadState } from "./image-upload-state";

const NO_PROGRESS = 0;

const progressed = (state: UploadState, progress: number): UploadState =>
  UploadState.$is("Uploading")(state)
    ? UploadState.Uploading({ progress: Math.max(state.progress, Math.min(1, progress)) })
    : state;

export const transitionUpload = (state: UploadState, event: UploadEvent): UploadState =>
  UploadEvent.$match(event, {
    Started: () => UploadState.Uploading({ progress: NO_PROGRESS }),
    Progressed: ({ progress }) => progressed(state, progress),
    DrawStarted: () => UploadState.Drawing(),
    Stored: () => UploadState.Idle(),
    Failed: ({ reason }) => UploadState.Failed({ reason }),
    Dismissed: () => (UploadState.$is("Failed")(state) ? UploadState.Idle() : state),
  });
