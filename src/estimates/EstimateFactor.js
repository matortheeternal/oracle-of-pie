export default class EstimateFactor {
    constructor(feature, value, { weight, mean }) {
        this.feature = feature;
        this.value = value;
        this.contribution = value === null ? 0 : weight * (value - mean);
    }

    get isPresent() {
        return this.value !== null && this.value !== 0;
    }

    static byImpact(a, b) {
        return Math.abs(b.contribution) - Math.abs(a.contribution);
    }
}
