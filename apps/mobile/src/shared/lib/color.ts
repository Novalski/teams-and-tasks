import { COLOR_HEX_REGEX } from "@teams-and-tasks/contracts";

export const BLACK = "#000000";
export const WHITE = "#FFFFFF";

function linearChannel(value: number): number {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

/** Luminância relativa (WCAG 2.x), de 0 (preto) a 1 (branco). */
export function relativeLuminance(hex: string): number {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

/** Texto preto ou branco, o que tiver mais contraste com o fundo `hex` (#RRGGBB). */
export function readableTextColor(hex: string): typeof BLACK | typeof WHITE {
  if (!COLOR_HEX_REGEX.test(hex)) return BLACK;
  const luminance = relativeLuminance(hex);
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithBlack = (luminance + 0.05) / 0.05;
  return contrastWithWhite >= contrastWithBlack ? WHITE : BLACK;
}
