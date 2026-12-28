// Pictures already asked for stay in the browser's cache; asking twice adds nothing.
const requested = new Set<string>();

/** Starts loading pictures the next screen will show, so they don't pop in when it arrives. */
export const preloadImages = (sources: ReadonlyArray<string>) => {
  for (const source of sources) {
    if (requested.has(source)) continue;
    requested.add(source);
    const image = new Image();
    image.decoding = "async";
    image.src = source;
  }
};
