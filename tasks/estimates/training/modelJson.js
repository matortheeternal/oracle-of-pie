const DIGITS = 6;

export function rounded(value) {
    return Number(value.toPrecision(DIGITS));
}
