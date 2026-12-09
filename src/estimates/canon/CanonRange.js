export default class CanonRange {
    constructor({ quantiles, edge, peers }) {
        this.quantiles = quantiles;
        this.edge = edge;
        this.peers = peers;
    }

    percentileOf(value) {
        const below = this.quantiles.filter(quantile => quantile < value).length;
        return below / this.quantiles.length;
    }

    exceeds(value) {
        return value > this.edge;
    }
}
