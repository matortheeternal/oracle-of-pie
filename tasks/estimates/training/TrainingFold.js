export default class TrainingFold {
    constructor(trainingSet, excludedSet = null) {
        this.trainingSet = trainingSet;
        this.excludedSet = excludedSet;
        this.matrix = trainingSet.matrix;
    }

    get rows() {
        this.cachedRows ??= Int32Array.from(this.matrix.rowsOutside(this.excludedSet));
        return this.cachedRows;
    }

    get sums() {
        const { total, bySet } = this.trainingSet.sums;
        if (this.excludedSet === null) return total;
        return total.minus(bySet.get(this.excludedSet));
    }

    get candidates() {
        const { features } = this.matrix;
        const { occurrences } = this.trainingSet;
        const columns = [];
        for (const [column, feature] of features.entries())
            if (occurrences.isGeneral(feature, this.excludedSet)) columns.push(column);
        return columns;
    }
}
