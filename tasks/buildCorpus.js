import fs from 'node:fs';
import Sifter from 'sigil-sifter';
import Magic from '@sigil-sifter/magic';
import ScryfallCard from '@sigil-sifter/magic-scryfall';
import { DATA } from './shared/paths.js';
import jsonlGz from './shared/jsonlGz.js';
import describeCard from './corpus/describeCard.js';

const [cardsPath, tagsPath, outDir = DATA, since = '2016-01-01'] = process.argv.slice(2);
const EXCLUDED_TYPES = [
    'token', 'basic', 'emblem', 'conspiracy', 'scheme', 'plane', 'phenomenon',
    'vanguard', 'dungeon', 'stickers', 'card'
];
const QUERY = [
    'game:paper', '-st:funny', '-st:memorabilia', '-st:token', '-st:minigame',
    ...EXCLUDED_TYPES.map(type => `-t:/\\b${type}\\b/`)
].join(' ');
const STANDARD_SET_TYPES = new Set(['expansion', 'core']);
const NOVELTY_BORDERS = new Set(['silver']);
const NOVELTY_STAMPS = new Set(['acorn']);
const NOVELTY_PROMOS = new Set(['playtest']);

function isNoveltyPrint(card) {
    if (NOVELTY_BORDERS.has(card.border_color)) return true;
    if (NOVELTY_STAMPS.has(card.security_stamp)) return true;
    return (card.promo_types ?? []).some(type => NOVELTY_PROMOS.has(type));
}

function isModernPrint(card) {
    if (card.released_at < since) return false;
    if (isNoveltyPrint(card)) return false;
    return !card.reprint || STANDARD_SET_TYPES.has(card.set_type);
}

const tagsByOracle = new Map();
const tagInfo = {};

function addTagging(oracleId, slug) {
    if (!tagsByOracle.has(oracleId)) tagsByOracle.set(oracleId, []);
    tagsByOracle.get(oracleId).push(slug);
}

function describeTag(tag) {
    return {
        id: tag.id,
        parents: tag.parent_ids,
        aliases: tag.aliases,
        description: tag.description,
        count: tag.taggings.length
    };
}

for await (const tag of jsonlGz(tagsPath)) {
    tagInfo[tag.slug] = describeTag(tag);
    for (const { oracle_id } of tag.taggings) addTagging(oracle_id, tag.slug);
}

class TaggedCard extends ScryfallCard {
    get tags() {
        return tagsByOracle.get(this.card.oracle_id) ?? [];
    }
}

const sifter = new Sifter();
Magic(sifter, TaggedCard);

const candidates = [];
let total = 0;
fs.mkdirSync(outDir, { recursive: true });
for await (const card of jsonlGz(cardsPath)) {
    total++;
    if (isModernPrint(card)) candidates.push(card);
}
const sifterStart = Date.now();
const matched = sifter.filter(candidates, QUERY);
const sifterMs = Date.now() - sifterStart;

function isBetterPrint(card, previous) {
    if (!previous) return true;
    if (card.promo !== previous.promo) return !card.promo;
    return card.released_at < previous.released_at;
}

const firstPrint = new Map();
for (const card of matched) {
    if (isBetterPrint(card, firstPrint.get(card.oracle_id)))
        firstPrint.set(card.oracle_id, card);
}

function describeTaggedCard(card) {
    return describeCard(card, tagsByOracle.get(card.oracle_id) ?? []);
}

const out = [...firstPrint.values()].map(describeTaggedCard);
fs.writeFileSync(`${outDir}/corpus.json`, JSON.stringify(out));
fs.writeFileSync(`${outDir}/tags.json`, JSON.stringify(tagInfo));
console.log({
    total,
    sinceDate: candidates.length,
    matched: matched.length,
    unique: out.length,
    sifterMs,
    tagged: out.filter(card => card.tags.length).length,
    tagCount: Object.keys(tagInfo).length
});
