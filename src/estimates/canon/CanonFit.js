import CanonRange from './CanonRange.js';
import { CANON_CHECKS } from './canonChecks.js';
import CANON_VALUE_RANGES from './canonValueRanges.json' with { type: 'json' };

const RANGES = new Map(Object.entries(CANON_VALUE_RANGES)
    .map(([feature, range]) => [feature, new CanonRange(range)]));

export default class CanonFit {
    static of(parsed, isRated) {
        return new CanonFit(isRated ? parsed.estimateFeatures : new Map());
    }

    constructor(features, ranges = RANGES) {
        this.features = features;
        this.ranges = ranges;
    }

    get flags() {
        const flagsOf = check => [...check(this.features, this.ranges)];
        this.cachedFlags ??= CANON_CHECKS.flatMap(flagsOf);
        return this.cachedFlags;
    }

    get isCanonLike() {
        return this.flags.length === 0;
    }

    get directions() {
        return [...new Set(this.flags.map(flag => flag.direction))];
    }
}
