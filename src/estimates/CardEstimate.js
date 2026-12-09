import EstimateFactor from './EstimateFactor.js';

function featureValue(features, feature) {
    return features.has(feature) ? features.get(feature) : 0;
}

export default class CardEstimate {
    static rates(card) {
        return card.isCreature || !card.isLand;
    }

    static of(parsed, model) {
        const isRated = CardEstimate.rates(parsed.card);
        return new CardEstimate(parsed.estimateFeatures, model, isRated);
    }

    constructor(features, model, isRated = true) {
        this.features = features;
        this.model = model;
        this.isRated = isRated;
    }

    factorFor([feature, weights]) {
        return new EstimateFactor(feature, featureValue(this.features, feature), weights);
    }

    get allFactors() {
        const entries = Object.entries(this.model.weights);
        this.cachedFactors ??= entries.map(entry => this.factorFor(entry));
        return this.cachedFactors;
    }

    get value() {
        if (!this.isRated) return null;
        const contributions = this.allFactors.map(factor => factor.contribution);
        return contributions.reduce((sum, value) => sum + value, this.model.intercept);
    }

    get factors() {
        if (!this.isRated) return [];
        const present = this.allFactors.filter(factor => factor.isPresent);
        return present.sort(EstimateFactor.byImpact);
    }
}
