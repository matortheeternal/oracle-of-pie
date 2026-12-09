import TreeShapWalk from './TreeShapWalk.js';

const LEAF = -1;

export default class DecisionTree {
    constructor({ feature, threshold, left, right, value, cover }) {
        this.feature = feature;
        this.threshold = threshold;
        this.left = left;
        this.right = right;
        this.value = value;
        this.cover = cover;
    }

    isLeaf(node) {
        return this.left[node] === LEAF;
    }

    childFor(node, vector) {
        const goesLeft = vector[this.feature[node]] <= this.threshold[node];
        return goesLeft ? this.left[node] : this.right[node];
    }

    otherChild(node, child) {
        return child === this.left[node] ? this.right[node] : this.left[node];
    }

    leafFor(vector) {
        let node = 0;
        while (!this.isLeaf(node)) node = this.childFor(node, vector);
        return node;
    }

    valueOf(vector) {
        return this.value[this.leafFor(vector)];
    }

    get expectedValue() {
        let total = 0;
        for (let node = 0; node < this.value.length; node++)
            if (this.isLeaf(node)) total += this.value[node] * this.cover[node];
        return total / this.cover[0];
    }

    addContributions(vector, phi) {
        new TreeShapWalk(this, vector, phi).visit(0, [], 1, 1, LEAF);
    }
}
