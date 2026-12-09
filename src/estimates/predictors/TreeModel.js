import DecisionTree from './DecisionTree.js';
import EstimateModel from './EstimateModel.js';
import featureValue from './featureValue.js';

export default class TreeModel extends EstimateModel {
    static get type() {
        return 'tree';
    }

    constructor({ base, features, fills, trees }) {
        super();
        this.base = base;
        this.features = features;
        this.fills = fills;
        this.trees = trees.map(tree => new DecisionTree(tree));
    }

    get baseline() {
        this.cachedBaseline ??= this.sumOverTrees(tree => tree.expectedValue);
        return this.cachedBaseline;
    }

    sumOverTrees(measure) {
        let total = this.base;
        for (const tree of this.trees) total += measure(tree);
        return total;
    }

    vectorOf(features) {
        return Float64Array.from(this.features, (feature, index) =>
            featureValue(features, feature) ?? this.fills[index]);
    }

    valueOf(features) {
        const vector = this.vectorOf(features);
        return this.sumOverTrees(tree => tree.valueOf(vector));
    }

    contributionsOf(features) {
        const vector = this.vectorOf(features);
        const phi = new Float64Array(this.features.length);
        for (const tree of this.trees) tree.addContributions(vector, phi);
        const contributions = new Map();
        for (const [index, feature] of this.features.entries())
            if (phi[index] !== 0) contributions.set(feature, phi[index]);
        return contributions;
    }
}
