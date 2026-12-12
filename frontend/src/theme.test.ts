import { expect, test } from "vitest";
import css from "./theme.css?raw";

type Colors = Record<string, string>;

function colorsIn(block: RegExp): Colors {
  const body = css.match(block)![1];
  const declarations = body.matchAll(/--color-([\w-]+): (#[0-9a-f]{6});/g);
  return Object.fromEntries([...declarations].map(([, name, value]) => [name, value]));
}

const light = colorsIn(/@theme static \{([^}]*)\}/);
// Dark mode starts from the light values, plus Tailwind's white and black
const dark: Colors = {
  white: "#ffffff",
  ...light,
  ...colorsIn(/:root\[data-theme="dark"\] \{([^}]*)\}/),
};

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(one: string, other: string) {
  const [high, low] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

// Each text color with the backgrounds it appears on
const PAIRS: [text: string, backgrounds: string[]][] = [
  ["ink", ["page", "panel", "menu", "hover", "menu-hover", "late"]],
  ["ink", ["tint-amber", "tint-blue", "tint-green"]],
  ["slate", ["page", "panel", "menu", "late"]],
  ["sea-ink", ["tint-green"]],
  ["amber-ink", ["tint-amber"]],
  ["raspberry", ["page", "panel"]],
  ["midnight", ["sea", "marigold", "coral"]],
  ["on-raspberry", ["raspberry"]],
  ["on-cerulean", ["cerulean"]],
  ["on-lost", ["lost"]],
  ["white", ["violet", "midnight"]],
  ["mist", ["midnight"]],
  ["selected-ink", ["selected"]],
];

test.each(PAIRS)("dark %s text meets AA on %s", (text, backgrounds) => {
  for (const background of backgrounds) {
    expect(contrast(dark[text], dark[background]), background).toBeGreaterThanOrEqual(4.5);
  }
});
