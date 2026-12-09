const QUANTILES = 100;

export default class EstimateDistribution {
    static of(values) {
        const sorted = Float64Array.from(values).sort();
        const quantiles = [];
        for (let step = 0; step <= QUANTILES; step++)
            quantiles.push(sorted[Math.round(step * (sorted.length - 1) / QUANTILES)]);
        return new EstimateDistribution(quantiles);
    }

    constructor(quantiles) {
        this.quantiles = quantiles;
    }

    percentileOf(value) {
        const below = this.quantiles.filter(quantile => quantile < value).length;
        return below / this.quantiles.length;
    }

    toJSON() {
        return this.quantiles;
    }
}
