export const MAX_BINS = 64;

function distinctSorted(values) {
    return [...new Set(values)].sort((a, b) => a - b);
}

function midpointsBetween(values) {
    const thresholds = [];
    for (let index = 1; index < values.length; index++)
        thresholds.push((values[index - 1] + values[index]) / 2);
    return thresholds;
}

function quantileValues(sorted) {
    const picks = [];
    for (let bin = 1; bin < MAX_BINS; bin++)
        picks.push(sorted[Math.floor(bin * sorted.length / MAX_BINS)]);
    return distinctSorted([...picks, sorted.at(-1)]);
}

function thresholdsFor(values) {
    const distinct = distinctSorted(values);
    if (distinct.length <= MAX_BINS) return midpointsBetween(distinct);
    const sorted = Float64Array.from(values).sort();
    return midpointsBetween(quantileValues(sorted));
}

function binOf(thresholds, value) {
    let low = 0;
    let high = thresholds.length;
    while (low < high) {
        const middle = (low + high) >> 1;
        if (value <= thresholds[middle]) {
            high = middle;
            continue;
        }
        low = middle + 1;
    }
    return low;
}

export default class FeatureBins {
    constructor(matrix) {
        this.width = matrix.width;
        this.height = matrix.height;
        this.thresholds = [];
        for (let column = 0; column < matrix.width; column++)
            this.thresholds.push(thresholdsFor(this.columnValues(matrix, column)));
        this.zeroBins = this.thresholds.map(thresholds => binOf(thresholds, 0));
        this.binAll(matrix);
    }

    columnValues(matrix, column) {
        const values = new Float64Array(matrix.height);
        for (let row = 0; row < matrix.height; row++)
            values[row] = matrix.values[row * this.width + column];
        return values;
    }

    binCount(column) {
        return this.thresholds[column].length + 1;
    }

    binAll(matrix) {
        this.bins = new Uint8Array(matrix.values.length);
        const columns = [];
        const entryBins = [];
        this.rowStarts = new Int32Array(matrix.height + 1);
        for (let row = 0; row < matrix.height; row++) {
            this.binRow(matrix, row, columns, entryBins);
            this.rowStarts[row + 1] = columns.length;
        }
        this.entryColumns = Int32Array.from(columns);
        this.entryBins = Uint8Array.from(entryBins);
    }

    binRow(matrix, row, columns, entryBins) {
        for (let column = 0; column < this.width; column++) {
            const value = matrix.values[row * this.width + column];
            const bin = binOf(this.thresholds[column], value);
            this.bins[row * this.width + column] = bin;
            if (bin === this.zeroBins[column]) continue;
            columns.push(column);
            entryBins.push(bin);
        }
    }

    binAt(row, column) {
        return this.bins[row * this.width + column];
    }
}
