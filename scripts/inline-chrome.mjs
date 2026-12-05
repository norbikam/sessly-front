import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const cssPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web-landing/chrome.css');

/** Navbar CSS in the document itself, so the first paint does not wait on a file. */
export function chromeStyleTag() {
  const css = fs.readFileSync(cssPath, 'utf8').replace(/<\/style/gi, '<\\/style');
  return `<style id="sessly-chrome">${css}</style>`;
}

export function inlineChrome(html) {
  const tag = chromeStyleTag();
  const stripped = html
    .replace(/<link rel="stylesheet" href="\/marketplace\/chrome\.css"\s*\/?>/g, '')
    .replace(/<style id="sessly-chrome">[\s\S]*?<\/style>/g, '');
  return stripped.replace(/<head[^>]*>/i, (open) => `${open}\n${tag}`);
}
