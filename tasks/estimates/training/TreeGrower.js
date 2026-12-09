import Histogram from './Histogram.js';
import TreeNodes from './TreeNodes.js';
import bestSplit from './bestSplit.js';

function strongestLeaf(leaves) {
    let strongest = -1;
    for (const [index, leaf] of leaves.entries()) {
        if (!leaf.split) continue;
        const best = leaves[strongest]?.split.gain ?? -Infinity;
        if (leaf.split.gain > best) strongest = index;
    }
    return strongest;
}

export default class TreeGrower {
    constructor(bins, candidates, options) {
        this.bins = bins;
        this.candidates = candidates;
        this.options = options;
    }

    leafOf(rows, histogram) {
        const node = this.nodes.add(rows.length);
        const split = bestSplit(histogram, this.candidates, this.options);
        return { node, rows, histogram, split };
    }

    grow(rows, residuals) {
        this.nodes = new TreeNodes();
        this.residuals = residuals;
        const leaves = [this.leafOf(rows, Histogram.of(this.bins, rows, residuals))];
        while (leaves.length < this.options.leaves) {
            const index = strongestLeaf(leaves);
            if (index < 0) break;
            leaves.splice(index, 1, ...this.splitLeaf(leaves[index]));
        }
        for (const leaf of leaves) this.settle(leaf);
        return { nodes: this.nodes, leaves };
    }

    partition(rows, { column, bin }) {
        const left = [];
        const right = [];
        for (const row of rows) {
            const side = this.bins.binAt(row, column) <= bin ? left : right;
            side.push(row);
        }
        return [left, right];
    }

    childHistograms(parent, [left, right]) {
        const smallerIsLeft = left.length <= right.length;
        const smallerRows = smallerIsLeft ? left : right;
        const smaller = Histogram.of(this.bins, smallerRows, this.residuals);
        const larger = parent.minus(smaller);
        return smallerIsLeft ? [smaller, larger] : [larger, smaller];
    }

    splitLeaf(leaf) {
        const sides = this.partition(leaf.rows, leaf.split);
        const histograms = this.childHistograms(leaf.histogram, sides);
        const children = sides.map((rows, index) => this.leafOf(rows, histograms[index]));
        const { column, bin } = leaf.split;
        const threshold = this.bins.thresholds[column][bin];
        this.nodes.split(leaf.node, column, threshold, children.map(child => child.node));
        return children;
    }

    settle(leaf) {
        const { learningRate, lambda } = this.options;
        const { total, count } = leaf.histogram;
        leaf.value = learningRate * total / (count + lambda);
        this.nodes.value[leaf.node] = leaf.value;
        leaf.histogram = null;
    }
}
