import CanonFlag, { ABOVE_CANON, BELOW_CANON } from './CanonFlag.js';

const MOSTLY_INACTIVE_LOSS = 0.8;
const CONDITION_LOSS = 'value:conditionLoss';

function* aboveCanon(features, ranges) {
    for (const [feature, range] of ranges) {
        const value = features.get(feature) ?? 0;
        if (!range.exceeds(value)) continue;
        const percentile = range.percentileOf(value);
        const { edge, peers } = range;
        const details = { feature, value, edge, percentile, peers };
        yield new CanonFlag('aboveCanon', ABOVE_CANON, details);
    }
}

function* mostlyInactive(features) {
    const loss = features.get(CONDITION_LOSS) ?? 0;
    if (loss < MOSTLY_INACTIVE_LOSS) return;
    const details = { feature: CONDITION_LOSS, value: loss };
    yield new CanonFlag('mostlyInactive', BELOW_CANON, details);
}

export const CANON_CHECKS = [aboveCanon, mostlyInactive];
