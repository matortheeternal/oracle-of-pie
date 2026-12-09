import rankCorrelation from './rankCorrelation.js';
import { COLORS, isMonoColored, mean } from './rankScores.js';

const MIN_COLOR_GROUP = 15;

function colorMeans(examples, score) {
    const means = [];
    for (const color of COLORS) {
        const group = examples.filter(example => isMonoColored(example, color));
        if (group.length < MIN_COLOR_GROUP) return null;
        means.push(mean(group.map(score)));
    }
    return means;
}

function weakest(values) {
    return values.indexOf(Math.min(...values));
}

export function colorScores(examples, predict, actual) {
    const predicted = colorMeans(examples, predict);
    const observed = colorMeans(examples, actual);
    if (!predicted || !observed) return { colorRanking: NaN, weakestColor: NaN };
    return {
        colorRanking: rankCorrelation(predicted, observed),
        weakestColor: Number(weakest(predicted) === weakest(observed))
    };
}
