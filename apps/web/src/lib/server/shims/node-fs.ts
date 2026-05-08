const unavailable = (method: string) => {
  throw new Error(`node:fs.${method} is not available in the Cloudflare Worker runtime`);
};

export const statSync = () => unavailable("statSync");
export const readFileSync = () => unavailable("readFileSync");

export default {
  statSync,
  readFileSync,
};
