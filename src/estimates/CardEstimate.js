import EstimateFactor from './EstimateFactor.js';
import featureValue from './predictors/featureValue.js';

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

    get allFactors() {
        this.cachedFactors ??= this.factorsFrom(this.contributions);
        return this.cachedFactors;
    }

    get contributions() {
        return this.model.contributionsOf(this.features);
    }

    factorsFrom(contributions) {
        const factors = [];
        for (const [feature, contribution] of contributions) {
            const value = featureValue(this.features, feature);
            factors.push(new EstimateFactor(feature, value, contribution));
        }
        return factors;
    }

    get value() {
        if (!this.isRated) return null;
        this.cachedValue ??= this.model.valueOf(this.features);
        return this.cachedValue;
    }

    get factors() {
        if (!this.isRated) return [];
        const present = this.allFactors.filter(factor => factor.isPresent);
        return present.sort(EstimateFactor.byImpact);
    }
}
