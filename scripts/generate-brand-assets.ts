import { mkdir, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import assert from "node:assert/strict";
import { BrandMark } from "../src/components/brand";

const svg = renderToStaticMarkup(createElement(BrandMark, { size: 512, className: undefined }));
await mkdir("public/icons", { recursive: true });
await writeFile("src/app/icon.svg", `${svg}\n`);
await writeFile("public/icons/brand-mark.svg", `${svg}\n`);
const content = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
for (const [file, size, padding] of [
  ["app-192.png", 192, 0], ["app-512.png", 512, 0],
  ["apple-touch-icon.png", 180, 0], ["app-maskable.png", 512, 6],
] as const) {
  const canvas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#F0B982"/><g transform="translate(${padding} ${padding}) scale(${(64 - padding * 2) / 64})">${content}</g></svg>`;
  const png = await sharp(Buffer.from(canvas)).resize(size, size).png().toBuffer();
  // Preserve the SVG's inherited fill when exporting; otherwise its outline
  // rectangle can silently cover the apricot gradient with solid black.
  const [red, green, blue] = await sharp(png).extract({ left: Math.floor(size / 8), top: Math.floor(size / 2), width: 1, height: 1 }).removeAlpha().raw().toBuffer();
  assert(red > 200 && green > 130 && red > green && green > blue, `${file}: lost the warm background during export`);
  await writeFile(`public/icons/${file}`, png);
}
console.log("Generated favicon, SVG master, app icons and Apple touch icon from BrandMark.");
