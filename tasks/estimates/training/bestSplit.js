import { MAX_BINS } from './FeatureBins.js';

function score(sum, count, lambda) {
    return sum * sum / (count + lambda);
}

function bestInColumn(histogram, column, options) {
    const { minLeaf, lambda } = options;
    const { total, count } = histogram;
    const parentScore = score(total, count, lambda);
    const last = histogram.bins.binCount(column) - 1;
    let best = null;
    let leftSum = 0;
    let leftCount = 0;
    for (let bin = 0; bin < last; bin++) {
        leftSum += histogram.sums[column * MAX_BINS + bin];
        leftCount += histogram.counts[column * MAX_BINS + bin];
        if (leftCount < minLeaf) continue;
        if (count - leftCount < minLeaf) break;
        const rightScore = score(total - leftSum, count - leftCount, lambda);
        const gain = score(leftSum, leftCount, lambda) + rightScore - parentScore;
        if (!best || gain > best.gain) best = { column, bin, gain };
    }
    return best;
}

export default function bestSplit(histogram, candidates, options) {
    let best = null;
    for (const column of candidates) {
        const split = bestInColumn(histogram, column, options);
        if (split && split.gain > (best?.gain ?? 0)) best = split;
    }
    return best;
}
