import fs from 'node:fs';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { PATHS } from './shared/paths.js';
import { writeReadableJson } from './shared/files.js';
import CanonCatalogBuilder from './canonCatalog/CanonCatalogBuilder.js';

const EXCLUDED_SET_TYPES = new Set([
    'funny', 'token', 'memorabilia', 'alchemy', 'minigame', 'vanguard', 'planechase',
    'archenemy', 'treasure_chest'
]);
const EXCLUDED_LAYOUTS = new Set([
    'token', 'double_faced_token', 'emblem', 'art_series', 'planar', 'scheme', 'vanguard'
]);

const [cardsPath] = process.argv.slice(2);

async function* jsonl(path) {
    const input = fs.createReadStream(path).pipe(zlib.createGunzip());
    const lines = readline.createInterface({ input, crlfDelay: Infinity });
    for await (const line of lines) if (line.trim()) yield JSON.parse(line);
}

function isCanonPrint(card) {
    if (card.digital || card.lang !== 'en') return false;
    return !EXCLUDED_SET_TYPES.has(card.set_type) && !EXCLUDED_LAYOUTS.has(card.layout);
}

const seen = new Set();
const builder = new CanonCatalogBuilder();
for await (const card of jsonl(cardsPath)) {
    if (!isCanonPrint(card) || seen.has(card.oracle_id)) continue;
    seen.add(card.oracle_id);
    builder.addCard(card);
}

const catalog = builder.build();
writeReadableJson(PATHS.canonCatalog, catalog);
console.log(
    `${seen.size} cards: ${catalog.abilityWords.length} ability words, `
    + `${Object.keys(catalog.tokens).length} tokens, `
    + `${Object.keys(catalog.batchTerms).length} batch terms, `
    + `${Object.keys(catalog.concepts).length} concepts`
);
