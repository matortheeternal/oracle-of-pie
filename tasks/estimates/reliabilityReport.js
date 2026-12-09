import { correlate, correlateWithinColor, summary } from './rankScores.js';

export const RELIABILITY_SCORES = ['all', 'withinColor', 'ceiling', 'ceilingWithinColor'];

function firstHalf(example) {
    return example.halves[0];
}

function secondHalf(example) {
    return example.halves[1];
}

function fullLength(halfCorrelation) {
    return 2 * halfCorrelation / (1 + halfCorrelation);
}

function ceiling(halfCorrelation) {
    return Math.sqrt(Math.max(0, fullLength(halfCorrelation)));
}

function setReliability(set, examples) {
    const all = correlate(examples, firstHalf, secondHalf);
    const withinColor = correlateWithinColor(examples, firstHalf, secondHalf);
    return {
        set,
        cards: examples.length,
        all,
        withinColor,
        ceiling: ceiling(all),
        ceilingWithinColor: ceiling(withinColor)
    };
}

export default function reliabilityReport(examples) {
    const halved = examples.filter(example => example.halves.every(Number.isFinite));
    const setNames = [...new Set(halved.map(example => example.set))].sort();
    const sets = setNames.map(set =>
        setReliability(set, halved.filter(example => example.set === set)));
    return { sets, mean: summary(sets, RELIABILITY_SCORES) };
}
