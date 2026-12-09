import { MAX_BINS } from './FeatureBins.js';

export default class Histogram {
    constructor(bins) {
        this.bins = bins;
        this.sums = new Float64Array(bins.width * MAX_BINS);
        this.counts = new Float64Array(bins.width * MAX_BINS);
        this.total = 0;
        this.count = 0;
    }

    static of(bins, rows, residuals) {
        const histogram = new Histogram(bins);
        for (const row of rows) histogram.addRow(row, residuals[row]);
        histogram.fillZeroBins();
        return histogram;
    }

    addRow(row, residual) {
        const { rowStarts, entryColumns, entryBins } = this.bins;
        this.total += residual;
        this.count++;
        for (let entry = rowStarts[row]; entry < rowStarts[row + 1]; entry++) {
            const index = entryColumns[entry] * MAX_BINS + entryBins[entry];
            this.sums[index] += residual;
            this.counts[index]++;
        }
    }

    fillZeroBins() {
        for (let column = 0; column < this.bins.width; column++) {
            const index = column * MAX_BINS + this.bins.zeroBins[column];
            this.sums[index] = this.total - this.columnTotal(this.sums, column);
            this.counts[index] = this.count - this.columnTotal(this.counts, column);
        }
    }

    columnTotal(values, column) {
        let total = 0;
        const start = column * MAX_BINS;
        for (let index = start; index < start + MAX_BINS; index++) total += values[index];
        return total;
    }

    minus(other) {
        const result = new Histogram(this.bins);
        result.total = this.total - other.total;
        result.count = this.count - other.count;
        for (let index = 0; index < this.sums.length; index++) {
            result.sums[index] = this.sums[index] - other.sums[index];
            result.counts[index] = this.counts[index] - other.counts[index];
        }
        return result;
    }
}
