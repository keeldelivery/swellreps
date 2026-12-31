import path from 'node:path';
process.env.PLAYWRIGHT_MODULE||=path.resolve(import.meta.dirname,'../../swellreps-web-v0.2.0/node_modules/playwright/index.mjs');
process.env.PLAYWRIGHT_EXECUTABLE||='/home/tj/.cache/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell';
await import('./ui24-browser.mjs');
if(!process.exitCode)await import('./browser.mjs');
if(!process.exitCode)await import('./browser-update24.mjs');
