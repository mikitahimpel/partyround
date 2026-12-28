export type Declaration = readonly [name: string, value: string];

const ROOT_FONT_SIZE_PX = 16;
const REM_DECIMALS = 4;

export function rem(px: number): string {
  if (px === 0) {
    return "0";
  }
  return `${Number((px / ROOT_FONT_SIZE_PX).toFixed(REM_DECIMALS))}rem`;
}

export function px(value: number): string {
  return value === 0 ? "0" : `${value}px`;
}

export function renderBlock(selector: string, declarations: ReadonlyArray<Declaration>): string {
  const lines = declarations.map(([name, value]) => `  --${name}: ${value};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}
