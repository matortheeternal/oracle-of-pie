export default function* valueFeatures(parsed) {
    const value = parsed.cardValue;
    for (const [feature, total] of value.totals)
        if (total > 0) yield [feature, total];
    if (value.conditionLoss > 0) yield ['value:conditionLoss', value.conditionLoss];
}
