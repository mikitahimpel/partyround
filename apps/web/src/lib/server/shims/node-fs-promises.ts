export const readFile = async () => {
  throw new Error("node:fs/promises.readFile is not available in the Cloudflare Worker runtime");
};

export default {
  readFile,
};
