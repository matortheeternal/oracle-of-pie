import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const DIST_DIR = 'dist';

fs.rmSync(DIST_DIR, { recursive: true, force: true });

await build({
    entryPoints: {
        index: 'src/index.js',
        inspectionCatalog: 'src/pie/inspectionCatalog.js'
    },
    outdir: DIST_DIR,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    minify: true,
    keepNames: true,
    external: ['mana-scribe']
});

const files = fs.readdirSync(DIST_DIR).sort();
for (const file of files) {
    const size = fs.statSync(path.join(DIST_DIR, file)).size;
    console.log(`${path.join(DIST_DIR, file)} (${(size / 1024).toFixed(1)} kB)`);
}
