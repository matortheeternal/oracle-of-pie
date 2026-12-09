import assert from 'node:assert/strict';
import test from 'node:test';
import estimateModelFor from './index.js';

const TREE = {
    feature: [0, 1, -1, -1, 2, -1, -1],
    threshold: [0.5, 2.5, 0, 0, 0.5, 0, 0],
    left: [1, 2, -1, -1, 5, -1, -1],
    right: [4, 3, -1, -1, 6, -1, -1],
    value: [0, 0, -1, 2, 0, 3, 5],
    cover: [100, 60, 20, 40, 40, 30, 10]
};

const SECOND_TREE = {
    feature: [1, 0, -1, -1, -1],
    threshold: [1.5, 0.5, 0, 0, 0],
    left: [1, 2, -1, -1, -1],
    right: [4, 3, -1, -1, -1],
    value: [0, 0, 0.5, -0.5, 1],
    cover: [100, 50, 25, 25, 50]
};

const TREE_MODEL = {
    type: 'tree',
    base: 0.25,
    features: ['a', 'b', 'c'],
    fills: [0, 2, 0],
    trees: [TREE, SECOND_TREE]
};

const LINEAR_MODEL = {
    type: 'linear', intercept: 1, weights: { a: { weight: 2, mean: 0 } }
};

function isLeaf(tree, node) {
    return tree.left[node] === -1;
}

function knownChild(tree, vector, node) {
    const goesLeft = vector[tree.feature[node]] <= tree.threshold[node];
    return goesLeft ? tree.left[node] : tree.right[node];
}

function conditionalValue(tree, vector, known, node = 0) {
    if (isLeaf(tree, node)) return tree.value[node];
    if (known.has(tree.feature[node]))
        return conditionalValue(tree, vector, known, knownChild(tree, vector, node));
    const expected = child => tree.cover[child] / tree.cover[node]
        * conditionalValue(tree, vector, known, child);
    return expected(tree.left[node]) + expected(tree.right[node]);
}

function factorial(n) {
    return n <= 1 ? 1 : n * factorial(n - 1);
}

function subsetOf(mask, count) {
    return new Set([...Array(count).keys()].filter(index => mask & (1 << index)));
}

function subsetsWithout(feature, count) {
    const subsets = [];
    for (let mask = 0; mask < 2 ** count; mask++)
        if (!(mask & (1 << feature))) subsets.push(subsetOf(mask, count));
    return subsets;
}

function marginalGain(trees, vector, subset, feature) {
    const withFeature = new Set([...subset, feature]);
    let gain = 0;
    for (const tree of trees) {
        gain += conditionalValue(tree, vector, withFeature)
            - conditionalValue(tree, vector, subset);
    }
    return gain;
}

function exactShapley(trees, vector, feature, count) {
    let total = 0;
    for (const subset of subsetsWithout(feature, count)) {
        const size = subset.size;
        const weight = factorial(size) * factorial(count - size - 1) / factorial(count);
        total += weight * marginalGain(trees, vector, subset, feature);
    }
    return total;
}

function featuresOf(vector) {
    return new Map(TREE_MODEL.features.map((name, index) => [name, vector[index]]));
}

function totalContribution(model, features) {
    let total = 0;
    for (const value of model.contributionsOf(features).values()) total += value;
    return total;
}

test('a tree model walks each tree to a leaf', () => {
    const model = estimateModelFor(TREE_MODEL);
    const features = new Map([['a', 1], ['c', 1]]);
    assert.equal(model.valueOf(features), 0.25 + 5 - 0.5);
});

test('a tree model fills unknown values', () => {
    const model = estimateModelFor(TREE_MODEL);
    const features = new Map([['b', null]]);
    assert.equal(model.valueOf(features), 0.25 - 1 + 1);
});

test('tree contributions match exact Shapley values', () => {
    const model = estimateModelFor(TREE_MODEL);
    const trees = [TREE, SECOND_TREE];
    for (const vector of [[0, 0, 0], [1, 3, 1], [0, 3, 0], [1, 1, 0]]) {
        const contributions = model.contributionsOf(featuresOf(vector));
        for (const [index, name] of TREE_MODEL.features.entries()) {
            const expected = exactShapley(trees, vector, index, 3);
            const actual = contributions.get(name) ?? 0;
            assert.ok(Math.abs(actual - expected) < 1e-9, `${name} at ${vector}`);
        }
    }
});

test('tree contributions sum to the value less the baseline', () => {
    const model = estimateModelFor(TREE_MODEL);
    const features = featuresOf([1, 3, 0]);
    const total = totalContribution(model, features);
    assert.ok(Math.abs(model.baseline + total - model.valueOf(features)) < 1e-9);
});

test('a blend weights its parts', () => {
    const parts = [
        { weight: 0.5, model: LINEAR_MODEL }, { weight: 0.5, model: TREE_MODEL }
    ];
    const model = estimateModelFor({ type: 'blend', parts });
    const features = new Map([['a', 1], ['c', 1]]);
    assert.equal(model.valueOf(features), 0.5 * 3 + 0.5 * 4.75);
    const total = totalContribution(model, features);
    assert.ok(Math.abs(model.baseline + total - model.valueOf(features)) < 1e-9);
});
