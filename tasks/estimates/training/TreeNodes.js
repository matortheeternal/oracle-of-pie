const LEAF = -1;

export default class TreeNodes {
    constructor() {
        this.feature = [];
        this.threshold = [];
        this.left = [];
        this.right = [];
        this.value = [];
        this.cover = [];
    }

    add(cover) {
        this.feature.push(LEAF);
        this.threshold.push(0);
        this.left.push(LEAF);
        this.right.push(LEAF);
        this.value.push(0);
        this.cover.push(cover);
        return this.cover.length - 1;
    }

    split(node, column, threshold, [left, right]) {
        this.feature[node] = column;
        this.threshold[node] = threshold;
        this.left[node] = left;
        this.right[node] = right;
    }

    get columns() {
        return this.feature.filter(column => column !== LEAF);
    }

    toJson(columnIndex, round) {
        return {
            feature: this.feature.map(column => columnIndex.get(column) ?? LEAF),
            threshold: this.threshold.map(round),
            left: this.left,
            right: this.right,
            value: this.value.map(round),
            cover: this.cover
        };
    }
}
