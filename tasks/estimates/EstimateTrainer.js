import ridgeRegression from './ridgeRegression.js';

const MIN_CARDS = 15;
const MIN_SETS = 3;
const ALPHA = 1000;
const MODEL_SIZE = 400;

function addOccurrences(sets, example) {
    for (const [feature, value] of example.features) {
        if (!value) continue;
        if (!sets.has(feature)) sets.set(feature, []);
        sets.get(feature).push(example.set);
    }
}

function featureSets(examples) {
    const sets = new Map();
    for (const example of examples) addOccurrences(sets, example);
    return sets;
}

function isGeneral(occurrences) {
    return occurrences.length >= MIN_CARDS && new Set(occurrences).size >= MIN_SETS;
}

function byStrength(a, b) {
    return Math.abs(b.standardized) - Math.abs(a.standardized);
}

const DIGITS = 6;

function usesEveryFeature() {
    return true;
}

function rounded(value) {
    return Number(value.toPrecision(DIGITS));
}

function modelOf({ intercept, terms }) {
    const weights = {};
    for (const { feature, weight, mean } of terms)
        weights[feature] = { weight: rounded(weight), mean: rounded(mean) };
    return { intercept: rounded(intercept), weights };
}

export default class EstimateTrainer {
    constructor(examples, options = {}) {
        const { size = MODEL_SIZE, alpha = ALPHA } = options;
        const { usesFeature = usesEveryFeature } = options;
        this.examples = examples;
        this.size = size;
        this.alpha = alpha;
        this.usesFeature = usesFeature;
        this.rows = examples.map(example => example.features);
        this.targets = examples.map(example => example.target);
    }

    isCandidate(feature, occurrences) {
        return this.usesFeature(feature) && isGeneral(occurrences);
    }

    get candidates() {
        const candidates = [];
        for (const [feature, occurrences] of featureSets(this.examples))
            if (this.isCandidate(feature, occurrences)) candidates.push(feature);
        return candidates.sort();
    }

    get selectedFeatures() {
        const { terms } = this.fit(this.candidates);
        const strongest = terms.sort(byStrength).slice(0, this.size);
        return strongest.map(term => term.feature).sort();
    }

    fit(features) {
        return ridgeRegression(this.rows, this.targets, features, this.alpha);
    }

    train() {
        return modelOf(this.fit(this.selectedFeatures));
    }
}
