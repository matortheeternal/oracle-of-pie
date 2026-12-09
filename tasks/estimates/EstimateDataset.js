import fs from 'node:fs';
import path from 'node:path';
import { readJson } from '../shared/files.js';
import { createCorpusScribe } from '../corpus/corpusScribe.js';
import parsePrintedCard from '../corpus/parsePrintedCard.js';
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
    static load(paths) {
        const extraCards = optionalJson(paths.estimateCards, []);
        const corpus = [...extraCards, ...readJson(paths.corpus)];
        const rarities = optionalJson(paths.estimateRarities, {});
        return new EstimateDataset(corpus, readAggregates(paths.estimateGames), rarities);
    }

    constructor(corpus, aggregates, rarities = {}) {
        this.scribe = createCorpusScribe(corpus);
        this.byName = cardsByName(corpus);
        this.aggregates = aggregates;
        this.rarities = rarities;
        this.parsed = new Map();
    }

    labelsFor(metric) {
        return this.aggregates.flatMap(aggregate => metric.labels(aggregate));
    }

    missingFor(metric) {
        const labels = this.labelsFor(metric);
        const unmatched = labels.filter(label => !this.byName.has(label.name));
        return unmatched.map(label => label.name);
    }

    cardFor(label) {
        const card = this.byName.get(label.name);
        const rarity = this.rarities[label.set]?.[label.name];
        return rarity ? { ...card, rarity } : card;
    }

    featuresFor(label, withBody) {
        const key = `${withBody}|${label.set}|${label.name}`;
        if (!this.parsed.has(key)) this.parsed.set(key, this.parse(label, withBody));
        return this.parsed.get(key);
    }

    parse(label, withBody) {
        const card = this.cardFor(label);
        const [main, ...rest] = card.faces;
        const faces = withBody ? card.faces : [withoutBody(main), ...rest];
        const parsed = parsePrintedCard(this.scribe, card, faces);
        return CardEstimate.rates(parsed.card) ? parsed.estimateFeatures : null;
    }

    exampleFor(label, withBody) {
        const features = this.featuresFor(label, withBody);
        if (!features) return null;
        return { ...label, colors: this.byName.get(label.name).colors, features };
    }

    examples(metric, { withBody = true } = {}) {
        const examples = [];
        for (const label of this.labelsFor(metric)) {
            if (!this.byName.has(label.name)) continue;
            const example = this.exampleFor(label, withBody);
            if (example) examples.push(example);
        }
        return examples;
    }
}
