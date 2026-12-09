import choleskySolve from './cholesky.js';

const MIN_VARIANCE = 1e-12;

function varyingColumns(sums, columns) {
    return columns.filter(column => sums.covariance(column, column) > MIN_VARIANCE);
}

class NormalEquations {
    constructor(sums, columns, alpha) {
        this.sums = sums;
        this.columns = columns;
        this.size = columns.length;
        this.scales = columns.map(column => Math.sqrt(sums.covariance(column, column)));
        this.gram = new Float64Array(this.size * this.size);
        this.moment = new Float64Array(this.size);
        for (let i = 0; i < this.size; i++) this.fillRow(i, alpha);
    }

    fillRow(i, alpha) {
        const { sums, columns, scales, size } = this;
        this.moment[i] = sums.count * sums.targetCovariance(columns[i]) / scales[i];
        for (let j = 0; j < size; j++) {
            const covariance = sums.covariance(columns[i], columns[j]);
            this.gram[i * size + j] = sums.count * covariance / (scales[i] * scales[j]);
        }
        this.gram[i * size + i] += alpha;
    }

    solve() {
        return choleskySolve(this.gram, this.moment, this.size);
    }
}

export default function ridgeFit(sums, candidates, alpha) {
    const columns = varyingColumns(sums, candidates);
    const equations = new NormalEquations(sums, columns, alpha);
    const coefficients = equations.solve();
    const terms = columns.map((column, index) => ({
        column,
        standardized: coefficients[index],
        weight: coefficients[index] / equations.scales[index],
        mean: sums.mean(column)
    }));
    return { intercept: sums.sumY / sums.count, terms };
}
