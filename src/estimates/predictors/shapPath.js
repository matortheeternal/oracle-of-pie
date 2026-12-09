export function extendPath(path, zero, one, feature) {
    const depth = path.length;
    path.push({ feature, zero, one, weight: depth === 0 ? 1 : 0 });
    for (let i = depth - 1; i >= 0; i--) {
        path[i + 1].weight += one * path[i].weight * (i + 1) / (depth + 1);
        path[i].weight = zero * path[i].weight * (depth - i) / (depth + 1);
    }
}

function unwindPresentWeights(path, { zero, one }) {
    const depth = path.length - 1;
    let next = path[depth].weight;
    for (let i = depth - 1; i >= 0; i--) {
        const previous = path[i].weight;
        path[i].weight = next * (depth + 1) / ((i + 1) * one);
        next = previous - path[i].weight * zero * (depth - i) / (depth + 1);
    }
}

function unwindAbsentWeights(path, { zero }) {
    const depth = path.length - 1;
    for (let i = depth - 1; i >= 0; i--)
        path[i].weight = path[i].weight * (depth + 1) / (zero * (depth - i));
}

function shiftElements(path, index) {
    for (let i = index; i < path.length - 1; i++) {
        const { feature, zero, one } = path[i + 1];
        Object.assign(path[i], { feature, zero, one });
    }
    path.pop();
}

export function unwindPath(path, index) {
    const element = path[index];
    const unwind = element.one === 0 ? unwindAbsentWeights : unwindPresentWeights;
    unwind(path, element);
    shiftElements(path, index);
}

function presentWeightSum(path, { zero, one }) {
    const depth = path.length - 1;
    let next = path[depth].weight;
    let total = 0;
    for (let i = depth - 1; i >= 0; i--) {
        const share = next / ((i + 1) * one);
        total += share;
        next = path[i].weight - share * zero * (depth - i);
    }
    return total;
}

function absentWeightSum(path, { zero }) {
    const depth = path.length - 1;
    let total = 0;
    for (let i = depth - 1; i >= 0; i--) total += path[i].weight / (zero * (depth - i));
    return total;
}

export function unwoundWeightSum(path, index) {
    const element = path[index];
    const sum = element.one === 0 ? absentWeightSum : presentWeightSum;
    return sum(path, element) * path.length;
}
