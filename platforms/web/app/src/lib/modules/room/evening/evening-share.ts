/**
 * Shares the evening's page through the system sheet where there is one, else copies its link.
 * A dismissed sheet is not a failure: nothing happens.
 */
export const shareEvening = async (title: string, url: string): Promise<"shared" | "copied"> => {
  if (typeof navigator.share === "function") {
    await navigator.share({ title, url }).catch(() => undefined);
    return "shared";
  }
  await navigator.clipboard.writeText(url);
  return "copied";
};
