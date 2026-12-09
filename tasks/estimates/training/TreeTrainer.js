import TreeGrower from './TreeGrower.js';
import { rounded } from './modelJson.js';

const TREE_OPTIONS = {
    trees: 200, leaves: 15, learningRate: 0.06, minLeaf: 20, lambda: 1
};

function meanResidual(targets, offsets, rows) {
    let total = 0;
    for (const row of rows) total += targets[row] - offsets[row];
    return total / rows.length;
}

function usedColumns(trees) {
    const columns = new Set(trees.flatMap(nodes => nodes.columns));
    return [...columns].sort((a, b) => a - b);
}

function applyLeaf({ rows, value }, predictions) {
    for (const row of rows) predictions[row] += value;
}

class Boosting {
    constructor(fold, offsets, base) {
        this.rows = fold.rows;
        this.targets = fold.matrix.targets;
        this.predictions = offsets.map(offset => offset + base);
        this.residuals = new Float64Array(offsets.length);
    }

    get currentResiduals() {
        for (const row of this.rows)
            this.residuals[row] = this.targets[row] - this.predictions[row];
        return this.residuals;
    }

    addTree(grower) {
        const { nodes, leaves } = grower.grow(this.rows, this.currentResiduals);
        for (const leaf of leaves) applyLeaf(leaf, this.predictions);
        return nodes;
    }
}

export default class TreeTrainer {
    static get key() {
        return 'tree';
    }

    constructor(options = {}) {
        this.options = { ...TREE_OPTIONS, ...options };
    }

    train(fold, offsets = new Float64Array(fold.matrix.height)) {
        const { matrix, rows } = fold;
        const { bins } = fold.trainingSet;
        const grower = new TreeGrower(bins, fold.candidates, this.options);
        const base = meanResidual(matrix.targets, offsets, rows);
        const boosting = new Boosting(fold, offsets, base);
        const trees = [];
        for (let index = 0; index < this.options.trees; index++)
            trees.push(boosting.addTree(grower));
        return this.modelOf(matrix, base, trees);
    }

    modelOf(matrix, base, trees) {
        const columns = usedColumns(trees);
        const columnIndex = new Map(columns.map((column, index) => [column, index]));
        return {
            type: TreeTrainer.key,
            base: rounded(base),
            features: columns.map(column => matrix.features[column]),
            fills: columns.map(column => rounded(matrix.fills[column])),
            trees: trees.map(nodes => nodes.toJson(columnIndex, rounded))
        };
    }
}
