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

function choleskySolve(matrix, vector, size) {
    const lower = choleskyFactor(matrix, size);
    return backSubstitute(lower, forwardSubstitute(lower, vector, size), size);
}

function columnMoments(rows, feature) {
    const values = rows.map(row => row.get(feature) ?? 0).filter(value => value !== null);
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const squares = values.reduce((sum, value) => sum + (value - mean) ** 2, 0);
    return { mean, scale: Math.sqrt(squares / values.length) };
}

function standardize(row, features, moments, out) {
    for (const [index, feature] of features.entries()) {
        const value = row.get(feature) ?? 0;
        if (value === null) continue;
        out[index] = (value - moments[index].mean) / moments[index].scale;
    }
}

function standardized(rows, features, moments) {
    const width = features.length;
    const matrix = new Float64Array(rows.length * width);
    for (const [index, row] of rows.entries()) {
        const out = matrix.subarray(index * width, (index + 1) * width);
        standardize(row, features, moments, out);
    }
    return matrix;
}

function addOuterProduct(gram, row, width) {
    for (let i = 0; i < width; i++) {
        if (row[i] === 0) continue;
        for (let j = 0; j <= i; j++) gram[i * width + j] += row[i] * row[j];
    }
}

function mirrorAndRegularize(gram, width, alpha) {
    for (let i = 0; i < width; i++) {
        gram[i * width + i] += alpha;
        for (let j = 0; j < i; j++) gram[j * width + i] = gram[i * width + j];
    }
}

function normalEquations(matrix, targets, width, alpha) {
    const gram = new Float64Array(width * width);
    const moment = new Float64Array(width);
    for (let r = 0; r < targets.length; r++) {
        const row = matrix.subarray(r * width, (r + 1) * width);
        for (let i = 0; i < width; i++) moment[i] += row[i] * targets[r];
        addOuterProduct(gram, row, width);
    }
    mirrorAndRegularize(gram, width, alpha);
    return { gram, moment };
}

function varying(candidates, rows) {
    const features = [];
    const moments = [];
    for (const feature of candidates) {
        const moment = columnMoments(rows, feature);
        if (moment.scale === 0) continue;
        features.push(feature);
        moments.push(moment);
    }
    return { features, moments };
}

export default function ridgeRegression(rows, targets, candidates, alpha) {
    const { features, moments } = varying(candidates, rows);
    const intercept = targets.reduce((sum, value) => sum + value, 0) / targets.length;
    const centered = targets.map(value => value - intercept);
    const matrix = standardized(rows, features, moments);
    const { gram, moment } = normalEquations(matrix, centered, features.length, alpha);
    const coefficients = choleskySolve(gram, moment, features.length);
    const terms = features.map((feature, index) => ({
        feature,
        standardized: coefficients[index],
        weight: coefficients[index] / moments[index].scale,
        mean: moments[index].mean
    }));
    return { intercept, terms };
}
