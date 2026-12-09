import EstimateModel from './EstimateModel.js';

function addScaled(total, contributions, weight) {
    for (const [feature, contribution] of contributions)
        total.set(feature, (total.get(feature) ?? 0) + weight * contribution);
}

export default class BlendModel extends EstimateModel {
    static get type() {
        return 'blend';
    }

    constructor({ parts }, build) {
        super();
        this.parts = parts.map(({ weight, model }) => ({ weight, model: build(model) }));
    }

    weightedSum(measure) {
        let total = 0;
        for (const { weight, model } of this.parts) total += weight * measure(model);
        return total;
    }

    get baseline() {
        return this.weightedSum(model => model.baseline);
    }

    valueOf(features) {
        return this.weightedSum(model => model.valueOf(features));
    }

    contributionsOf(features) {
        const total = new Map();
        for (const { weight, model } of this.parts)
            addScaled(total, model.contributionsOf(features), weight);
        return total;
    }
}
