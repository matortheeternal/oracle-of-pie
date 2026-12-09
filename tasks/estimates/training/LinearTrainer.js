import ridgeFit from './ridgeFit.js';
import { rounded } from './modelJson.js';

const LINEAR_OPTIONS = { alpha: 1000, size: 400 };

function byStrength(a, b) {
    return Math.abs(b.standardized) - Math.abs(a.standardized);
}

export default class LinearTrainer {
    static get key() {
        return 'linear';
    }

    constructor(options = {}) {
        this.options = { ...LINEAR_OPTIONS, ...options };
    }

    train(fold) {
        const { alpha, size } = this.options;
        const { sums } = fold;
        const { terms } = ridgeFit(sums, fold.candidates, alpha);
        const strongest = terms.sort(byStrength).slice(0, size).map(term => term.column);
        const selected = strongest.sort((a, b) => a - b);
        return this.modelOf(fold.matrix, ridgeFit(sums, selected, alpha));
    }

    modelOf(matrix, { intercept, terms }) {
        const weights = {};
        for (const { column, weight, mean } of terms) {
            const feature = matrix.features[column];
            weights[feature] = { weight: rounded(weight), mean: rounded(mean) };
        }
        return { type: LinearTrainer.key, intercept: rounded(intercept), weights };
    }
}
