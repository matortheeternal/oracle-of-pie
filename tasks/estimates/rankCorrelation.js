function averageRanks(values) {
    const indexed = values.map((value, index) => [value, index]);
    const order = indexed.sort((a, b) => a[0] - b[0]);
    const ranks = new Array(values.length);
    let start = 0;
    while (start < order.length) {
        let end = start;
        while (end + 1 < order.length && order[end + 1][0] === order[start][0]) end++;
        for (let i = start; i <= end; i++) ranks[order[i][1]] = (start + end) / 2;
        start = end + 1;
    }
    return ranks;
}

function pearson(left, right) {
    const meanLeft = left.reduce((sum, value) => sum + value, 0) / left.length;
    const meanRight = right.reduce((sum, value) => sum + value, 0) / right.length;
    let covariance = 0;
    let varianceLeft = 0;
    let varianceRight = 0;
    for (let i = 0; i < left.length; i++) {
        covariance += (left[i] - meanLeft) * (right[i] - meanRight);
        varianceLeft += (left[i] - meanLeft) ** 2;
        varianceRight += (right[i] - meanRight) ** 2;
    }
    return covariance / Math.sqrt(varianceLeft * varianceRight);
}

export default function rankCorrelation(left, right) {
    return pearson(averageRanks(left), averageRanks(right));
}
