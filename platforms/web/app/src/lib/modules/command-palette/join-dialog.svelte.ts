// One join dialog for the whole site: every way in (the landing, the footer, the dashboard,
// the palette's Join command) opens this, and the palette mounts the one dialog that reads it.
export const joinDialog = $state({ open: false });

export function openJoinDialog(): void {
  joinDialog.open = true;
}
