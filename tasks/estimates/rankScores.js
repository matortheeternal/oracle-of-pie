import rankCorrelation from './rankCorrelation.js';

export const COLORS = ['W', 'U', 'B', 'R', 'G'];
const MIN_COLOR_GROUP = 15;

export function mean(values) {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function isMonoColored(example, color) {
    return example.colors.length === 1 && example.colors[0] === color;
}

const MIN_SET_CARDS = 100;

function isMeasured(row) {
    return (row.cards ?? 0) >= MIN_SET_CARDS;
}

export function summary(rows, keys) {
    const measured = rows.filter(isMeasured);
    const average = key => mean(measured.map(row => row[key]).filter(Number.isFinite));
    return Object.fromEntries(keys.map(key => [key, average(key)]));
}

export function correlate(examples, predict, actual) {
    return rankCorrelation(examples.map(predict), examples.map(actual));
}

export function correlateWithinColor(examples, predict, actual) {
    const scores = [];
    for (const color of COLORS) {
        const group = examples.filter(example => isMonoColored(example, color));
        if (group.length < MIN_COLOR_GROUP) continue;
        scores.push(correlate(group, predict, actual));
    }
    return mean(scores);
}
