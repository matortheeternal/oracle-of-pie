export default class EstimateFactor {
    constructor(feature, value, contribution) {
        this.feature = feature;
        this.value = value;
        this.contribution = contribution;
    }

    get isPresent() {
        return this.value !== null && this.value !== 0;
    }

    static byImpact(a, b) {
        return Math.abs(b.contribution) - Math.abs(a.contribution);
    }
}
