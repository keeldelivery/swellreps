import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const info=JSON.parse(fs.readFileSync(root+'/dist/build-info.json'));
const runtime=fs.readFileSync(root+'/.qa/runtime.js','utf8').replaceAll('__BUILD_ID__',info.release).replaceAll(/<\/script/gi,'<\\/script');
const css=fs.readFileSync(root+'/src/styles/app.css','utf8');
fs.writeFileSync(root+'/SeaGym_v0.0.13.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#081925"><title>SeaGym 0.0.13</title><style>${css}</style></head><body><div id="app"></div><script>${runtime}</script></body></html>`);
console.log('Standalone offline HTML built from the same source · '+info.release);
