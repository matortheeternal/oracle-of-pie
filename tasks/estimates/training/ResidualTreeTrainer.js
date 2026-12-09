import estimateModelFor from '../../../src/estimates/predictors/index.js';
import LinearTrainer from './LinearTrainer.js';
import TreeTrainer from './TreeTrainer.js';

function rowFeatures(matrix, row) {
    const values = matrix.row(row);
    return new Map(matrix.features.map((feature, column) => [feature, values[column]]));
}

export default class ResidualTreeTrainer {
    static get key() {
        return 'residual';
    }

    constructor(options = {}) {
        this.linear = new LinearTrainer();
        this.trees = new TreeTrainer(options);
    }

    offsetsFrom(model, fold) {
        const offsets = new Float64Array(fold.matrix.height);
        for (const row of fold.rows)
            offsets[row] = model.valueOf(rowFeatures(fold.matrix, row));
        return offsets;
    }

    train(fold) {
        const linear = this.linear.train(fold);
        const offsets = this.offsetsFrom(estimateModelFor(linear), fold);
        const trees = this.trees.train(fold, offsets);
        const parts = [{ weight: 1, model: linear }, { weight: 1, model: trees }];
        return { type: 'blend', parts };
    }
}
