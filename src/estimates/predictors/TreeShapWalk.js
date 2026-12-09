import { extendPath, unwindPath, unwoundWeightSum } from './shapPath.js';

function copyPath(path) {
    return path.map(element => ({ ...element }));
}

export default class TreeShapWalk {
    constructor(tree, vector, phi) {
        this.tree = tree;
        this.vector = vector;
        this.phi = phi;
    }

    creditLeaf(path, value) {
        for (let i = 1; i < path.length; i++) {
            const { feature, zero, one } = path[i];
            this.phi[feature] += unwoundWeightSum(path, i) * (one - zero) * value;
        }
    }

    visit(node, parentPath, zero, one, feature) {
        const path = copyPath(parentPath);
        extendPath(path, zero, one, feature);
        if (this.tree.isLeaf(node)) {
            this.creditLeaf(path, this.tree.value[node]);
            return;
        }
        this.visitChildren(node, path);
    }

    visitChildren(node, path) {
        const { tree } = this;
        const split = tree.feature[node];
        const incoming = { zero: 1, one: 1 };
        const index = path.findIndex(element => element.feature === split);
        if (index > 0) {
            Object.assign(incoming, { zero: path[index].zero, one: path[index].one });
            unwindPath(path, index);
        }
        const hot = tree.childFor(node, this.vector);
        const cold = tree.otherChild(node, hot);
        const share = child => tree.cover[child] / tree.cover[node] * incoming.zero;
        this.visit(hot, path, share(hot), incoming.one, split);
        this.visit(cold, path, share(cold), 0, split);
    }
}
