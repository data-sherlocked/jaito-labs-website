// Renders the social share image (og-image.png) and the app icons into site/.
// Needs Playwright with Chromium:  npm i -D playwright && npx playwright install chromium
// Run from the project root:        node tools/make-images.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const css = pathToFileURL(join(root, 'site/assets/styles.css')).href;
const icons = read('src/partials/icons.html');
const heroArt = read('src/partials/hero-art.html').replace('<div data-traces></div>', '');
const favicon = read('site/favicon.svg');

const card = `<!DOCTYPE html><html lang="en" class="js"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=block">
<link rel="stylesheet" href="${css}">
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fff;color:#0e0e0e;color-scheme:light}
  *,*::before,*::after{animation:none!important;transition:none!important}
  .og{display:grid;grid-template-columns:600px 600px;height:630px}
  .l{display:flex;flex-direction:column;justify-content:space-between;padding:56px 48px 52px 64px;border-top:14px solid #0e0e0e}
  .brand{display:flex;align-items:center;gap:16px;font:800 34px/1 Archivo,sans-serif;letter-spacing:-.01em}
  .brand svg{width:54px;height:54px}
  h1{font:800 54px/1.04 Archivo,sans-serif;font-stretch:110%;letter-spacing:-.025em;margin:0}
  .tags{display:flex;gap:12px;font:600 21px/1 Archivo,sans-serif}
  .tags span{border:2px solid #0e0e0e;padding:11px 16px}
  .tags span:first-child{background:#e4002b;border-color:#e4002b;color:#fff}
  .r{background:#e4002b;display:grid;place-items:center;overflow:hidden}
  .r .hero-art{background:none;padding:0;width:600px;height:630px}
  .r .art{width:560px;height:auto}
</style></head><body>${icons}
<div class="og"><div class="l">
  <div class="brand">${favicon}Jaito Labs</div>
  <h1>Software and hardware tools, designed and built in one lab.</h1>
  <div class="tags"><span>Software</span><span>Hardware</span><span>Firmware</span></div>
</div><div class="r">${heroArt}</div></div></body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'jaito-og-'));
const cardFile = join(dir, 'card.html');
writeFileSync(cardFile, card);

const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
const browser = await chromium.launch({ proxy, args: proxy ? ['--ignore-certificate-errors'] : [] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(cardFile).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, 'site/og-image.png') });

  // Icons: the favicon mark on a solid square, sized for Android, iOS and search results
  const svg = favicon.replace('rx="3"', 'rx="0"');
  for (const [name, size, pad] of [["icon-192.png", 192, 16], ["icon-512.png", 512, 42], ["apple-touch-icon.png", 180, 15]]) {
    const p = await browser.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><body style="margin:0;background:#0e0e0e"><div style="width:${size}px;height:${size}px;padding:${pad}px;box-sizing:border-box">${svg.replace('<svg ', `<svg width="${size - 2 * pad}" height="${size - 2 * pad}" `)}</div></body></html>`);
    await p.screenshot({ path: join(root, 'site', name), omitBackground: false });
    await p.close();
  }
  console.log('Wrote site/og-image.png, site/icon-192.png, site/icon-512.png, site/apple-touch-icon.png');
} finally {
  await browser.close();
}
