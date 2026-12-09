const QUANTILES = 100;
const EDGE = 0.995;
const PEER_COUNT = 5;

function rounded(value) {
    return Number(value.toPrecision(4));
}

function quantileAt(sorted, share) {
    return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))].value;
}

export default class CanonValueRanges {
    constructor(features) {
        this.samples = new Map(features.map(feature => [feature, []]));
    }

    add(name, features) {
        for (const [feature, samples] of this.samples) {
            const value = features.get(feature) ?? 0;
            if (value > 0) samples.push({ name, value });
        }
    }

    rangeOf(samples) {
        const sorted = samples.sort((a, b) => a.value - b.value);
        const quantiles = [];
        for (let step = 0; step <= QUANTILES; step++)
            quantiles.push(rounded(quantileAt(sorted, step / QUANTILES)));
        const peers = sorted.slice(-PEER_COUNT).reverse().map(sample => sample.name);
        return { quantiles, edge: rounded(quantileAt(sorted, EDGE)), peers };
    }

    toJSON() {
        const ranges = {};
        for (const [feature, samples] of this.samples)
            ranges[feature] = this.rangeOf(samples);
        return ranges;
    }
}
