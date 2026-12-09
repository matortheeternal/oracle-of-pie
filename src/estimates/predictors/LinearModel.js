import EstimateModel from './EstimateModel.js';
import featureValue from './featureValue.js';

export default class LinearModel extends EstimateModel {
    static get type() {
        return 'linear';
    }

    constructor({ intercept, weights }) {
        super();
        this.intercept = intercept;
        this.weights = Object.entries(weights);
    }

    get baseline() {
        return this.intercept;
    }

    contributionsOf(features) {
        const contributions = new Map();
        for (const [feature, { weight, mean }] of this.weights) {
            const value = featureValue(features, feature);
            if (value === null) continue;
            contributions.set(feature, weight * (value - mean));
        }
        return contributions;
    }
}
