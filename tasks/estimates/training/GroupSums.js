function nonzeroColumns(row) {
    const columns = [];
    for (let column = 0; column < row.length; column++)
        if (row[column] !== 0) columns.push(column);
    return columns;
}

function subtractInto(result, left, right) {
    for (let i = 0; i < result.length; i++) result[i] = left[i] - right[i];
}

export default class GroupSums {
    constructor(width) {
        this.width = width;
        this.count = 0;
        this.sumY = 0;
        this.sumX = new Float64Array(width);
        this.sumXY = new Float64Array(width);
        this.sumXX = new Float64Array(width * width);
    }

    add(row, target) {
        this.count++;
        this.sumY += target;
        const columns = nonzeroColumns(row);
        for (const i of columns) {
            this.sumX[i] += row[i];
            this.sumXY[i] += row[i] * target;
            this.addProducts(row, i, columns);
        }
    }

    addProducts(row, i, columns) {
        const offset = i * this.width;
        for (const j of columns) this.sumXX[offset + j] += row[i] * row[j];
    }

    minus(other) {
        const result = new GroupSums(this.width);
        result.count = this.count - other.count;
        result.sumY = this.sumY - other.sumY;
        subtractInto(result.sumX, this.sumX, other.sumX);
        subtractInto(result.sumXY, this.sumXY, other.sumXY);
        subtractInto(result.sumXX, this.sumXX, other.sumXX);
        return result;
    }

    mean(column) {
        return this.sumX[column] / this.count;
    }

    covariance(i, j) {
        const meanProduct = this.sumXX[i * this.width + j] / this.count;
        return meanProduct - this.mean(i) * this.mean(j);
    }

    targetCovariance(column) {
        const meanTarget = this.sumY / this.count;
        return this.sumXY[column] / this.count - this.mean(column) * meanTarget;
    }
}
