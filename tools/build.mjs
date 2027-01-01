// bundles the mountain and the race into docs/js/mountain.js. usage: MODS=<folder with three and esbuild> node tools/build.mjs
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), mods = process.env.MODS || path.join(root, 'node_modules'), esbuild = createRequire(path.join(mods, 'x.js'))('esbuild'), out = path.join(root, 'docs/js/mountain.js');
await esbuild.build({ entryPoints: [path.join(root, 'src3d/game.js')], bundle: true, minify: true, format: 'esm', target: 'es2020', nodePaths: [mods], outfile: out, legalComments: 'eof', banner: { js: '/* The mountain and the race. Built from src3d/ by tools/build.mjs. Contains three.js, (c) 2010-2026 three.js authors, MIT license. */' } });
console.log('mountain.js', Math.round(fs.statSync(out).size / 1024) + ' KB');
