import fs from 'node:fs';
import path from 'node:path';
import { readJson, writeJson } from '../shared/files.js';
import { PATHS } from '../shared/paths.js';
import jsonlGz from '../shared/jsonlGz.js';
import describeCard from '../corpus/describeCard.js';

const NON_CARD_LAYOUTS = new Set(['token', 'double_faced_token', 'art_series', 'emblem']);
const USAGE = 'usage: npm run estimate-cards -- default-cards-*.jsonl.gz';
const [cardsPath] = process.argv.slice(2);
if (!cardsPath) throw new Error(USAGE);

function addDraftedSet(drafted, aggregate) {
    const set = aggregate.expansion.toLowerCase();
    for (const name of Object.keys(aggregate.all.cards)) {
        if (!drafted.has(name)) drafted.set(name, new Set());
        drafted.get(name).add(set);
    }
}

function draftedSets() {
    const drafted = new Map();
    for (const file of fs.readdirSync(PATHS.estimateGames)) {
        const aggregate = readJson(path.join(PATHS.estimateGames, file));
        addDraftedSet(drafted, aggregate);
    }
    return drafted;
}

function corpusNames() {
    const corpus = readJson(PATHS.corpus);
    return new Set(corpus.flatMap(card => [card.name, card.faces[0].name]));
}

function draftedName(card, drafted) {
    if (drafted.has(card.name)) return card.name;
    const front = card.card_faces?.[0]?.name;
    return drafted.has(front) ? front : null;
}

function isPlayableCard(card) {
    return card.lang === 'en' && !NON_CARD_LAYOUTS.has(card.layout);
}

class CardCollector {
    constructor(drafted, known) {
        this.drafted = drafted;
        this.known = known;
        this.missing = new Map();
        this.rarities = {};
    }

    add(card) {
        const name = isPlayableCard(card) ? draftedName(card, this.drafted) : null;
        if (!name) return;
        const fromDraftedSet = this.drafted.get(name).has(card.set);
        if (fromDraftedSet) this.addRarity(card, name);
        if (!this.known.has(name)) this.addMissing(card, name, fromDraftedSet);
    }

    addRarity(card, name) {
        const set = card.set.toUpperCase();
        this.rarities[set] ??= {};
        this.rarities[set][name] = card.rarity;
    }

    addMissing(card, name, fromDraftedSet) {
        if (this.missing.has(name) && !fromDraftedSet) return;
        this.missing.set(name, card);
    }
}

const drafted = draftedSets();
const collector = new CardCollector(drafted, corpusNames());
for await (const card of jsonlGz(cardsPath)) collector.add(card);
const missingCards = [...collector.missing.values()];
writeJson(PATHS.estimateCards, missingCards.map(card => describeCard(card)));
writeJson(PATHS.estimateRarities, collector.rarities);
const sets = Object.values(collector.rarities);
const rarities = sets.reduce((count, set) => count + Object.keys(set).length, 0);
const missingCount = missingCards.length;
console.log(`${missingCount} cards outside the corpus; ${rarities} drafted rarities`);
