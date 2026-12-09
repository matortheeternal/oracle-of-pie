import fs from 'node:fs';
import path from 'node:path';
import { readJson } from '../shared/files.js';
import { createCorpusScribe } from '../corpus/corpusScribe.js';
import parsePrintedFace from '../corpus/parsePrintedFace.js';
import CardEstimate from '../../src/estimates/CardEstimate.js';

function cardsByName(corpus) {
    const byName = new Map();
    for (const card of corpus) {
        byName.set(card.name, card);
        byName.set(card.faces[0].name, card);
    }
    return byName;
}

function optionalJson(file, fallback) {
    return fs.existsSync(file) ? readJson(file) : fallback;
}

function readAggregates(gamesDir) {
    const files = fs.readdirSync(gamesDir).filter(file => file.endsWith('.json'));
    return files.map(file => readJson(path.join(gamesDir, file)));
}

function withoutBody(face) {
    return { ...face, power: null, toughness: null };
}

export default class EstimateDataset {
    static load(paths, metric) {
        const extraCards = optionalJson(paths.estimateCards, []);
        const corpus = [...extraCards, ...readJson(paths.corpus)];
        const rarities = optionalJson(paths.estimateRarities, {});
        const aggregates = readAggregates(paths.estimateGames);
        const labels = aggregates.flatMap(aggregate => metric.labels(aggregate));
        return new EstimateDataset(corpus, labels, rarities);
    }

    constructor(corpus, labels, rarities = {}) {
        this.scribe = createCorpusScribe(corpus);
        this.byName = cardsByName(corpus);
        this.labels = labels;
        this.rarities = rarities;
        const unmatched = labels.filter(label => !this.byName.has(label.name));
        this.missing = unmatched.map(label => label.name);
    }

    cardFor(label) {
        const card = this.byName.get(label.name);
        const rarity = this.rarities[label.set]?.[label.name];
        return rarity ? { ...card, rarity } : card;
    }

    exampleFor(label, withBody) {
        const card = this.cardFor(label);
        const face = withBody ? card.faces[0] : withoutBody(card.faces[0]);
        const parsed = parsePrintedFace(this.scribe, card, face);
        if (!CardEstimate.rates(parsed.card)) return null;
        return { ...label, colors: card.colors, features: parsed.estimateFeatures };
    }

    examples({ withBody = true } = {}) {
        const examples = [];
        for (const label of this.labels) {
            if (!this.byName.has(label.name)) continue;
            const example = this.exampleFor(label, withBody);
            if (example) examples.push(example);
        }
        return examples;
    }
}
