import estimateModelFor from '../../src/estimates/predictors/index.js';
import { colorScores } from './colorScores.js';
import { correlate, correlateWithinColor, summary } from './rankScores.js';

export const HOLDOUT_SCORES = [
    'all', 'withinColor', 'novel', 'withoutBody', 'colorRanking', 'weakestColor'
];

function targetOf(example) {
    return example.target;
}

function inSet(examples, set) {
    return examples.filter(example => example.set === set);
}

function heldOutSet(set, trainingSet, bodilessExamples, trainer) {
    const { examples } = trainingSet;
    const model = estimateModelFor(trainer.train(trainingSet.fold(set)));
    const predict = example => model.valueOf(example.features);
    const trainedNames = new Set();
    for (const example of examples)
        if (example.set !== set) trainedNames.add(example.name);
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

export default function holdoutReport(trainingSet, bodilessExamples, trainer) {
    const sets = trainingSet.setNames.map(set =>
        heldOutSet(set, trainingSet, bodilessExamples, trainer));
    return { sets, mean: summary(sets, HOLDOUT_SCORES) };
}
