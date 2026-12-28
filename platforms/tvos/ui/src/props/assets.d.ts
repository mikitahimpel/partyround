// Metro turns an imported image into an asset id that `<Image source>` accepts.
declare module "*.webp" {
  const source: number;
  export default source;
}
