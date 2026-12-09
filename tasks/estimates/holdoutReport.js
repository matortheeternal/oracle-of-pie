import CardEstimate from '../../src/estimates/CardEstimate.js';
import EstimateTrainer from './EstimateTrainer.js';
import { colorScores } from './colorScores.js';
import { correlate, correlateWithinColor, summary } from './rankScores.js';

export const HOLDOUT_SCORES = [
    'all', 'withinColor', 'novel', 'withoutBody', 'colorRanking', 'weakestColor'
];

function targetOf(example) {
    return example.target;
}

function predictor(model) {
    return example => new CardEstimate(example.features, model).value;
}

function inSet(examples, set) {
    return examples.filter(example => example.set === set);
}

function heldOutSet(set, examples, bodilessExamples, metric) {
    const training = examples.filter(example => example.set !== set);
    const usesFeature = feature => metric.usesFeature(feature);
    const predict = predictor(new EstimateTrainer(training, { usesFeature }).train());
    const trainedNames = new Set(training.map(example => example.name));
    const held = inSet(examples, set);
    const novel = held.filter(example => !trainedNames.has(example.name));
    return {
        set,
        cards: held.length,
        all: correlate(held, predict, targetOf),
        withinColor: correlateWithinColor(held, predict, targetOf),
        novel: correlate(novel, predict, targetOf),
        withoutBody: correlate(inSet(bodilessExamples, set), predict, targetOf),
        ...colorScores(held, predict, targetOf)
    };
}

export default function holdoutReport(examples, bodilessExamples, metric) {
    const setNames = [...new Set(examples.map(example => example.set))].sort();
    const sets = setNames.map(set => heldOutSet(set, examples, bodilessExamples, metric));
    return { sets, mean: summary(sets, HOLDOUT_SCORES) };
}
