function dot(matrix, leftOffset, rightOffset, length) {
    let sum = 0;
    for (let k = 0; k < length; k++)
        sum += matrix[leftOffset + k] * matrix[rightOffset + k];
    return sum;
}

function choleskyEntry(matrix, lower, size, row, col) {
    const sum = matrix[row * size + col] - dot(lower, row * size, col * size, col);
    if (row === col) return Math.sqrt(sum);
    return sum / lower[col * size + col];
}

function choleskyFactor(matrix, size) {
    const lower = new Float64Array(size * size);
    for (let row = 0; row < size; row++) {
        for (let col = 0; col <= row; col++)
            lower[row * size + col] = choleskyEntry(matrix, lower, size, row, col);
    }
    return lower;
}

function forwardSubstitute(lower, vector, size) {
    const result = new Float64Array(size);
    for (let row = 0; row < size; row++) {
        let sum = vector[row];
        for (let k = 0; k < row; k++) sum -= lower[row * size + k] * result[k];
        result[row] = sum / lower[row * size + row];
    }
    return result;
}

function backSubstitute(lower, vector, size) {
    const result = new Float64Array(size);
    for (let row = size - 1; row >= 0; row--) {
        let sum = vector[row];
        for (let k = row + 1; k < size; k++) sum -= lower[k * size + row] * result[k];
        result[row] = sum / lower[row * size + row];
    }
    return result;
}

export default function choleskySolve(matrix, vector, size) {
    const lower = choleskyFactor(matrix, size);
    return backSubstitute(lower, forwardSubstitute(lower, vector, size), size);
}
