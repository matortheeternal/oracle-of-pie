const BANDS = {
    top: { min: 0.9, max: 1 },
    weak: { min: 0, max: 0.4 },
    bottom: { min: 0, max: 0.1 }
};

export default class EstimateBand {
    constructor(name) {
        if (!BANDS[name]) throw new Error(`Unknown estimate band "${name}"`);
        this.name = name;
        this.range = BANDS[name];
    }

    contains(percentile) {
        return percentile >= this.range.min && percentile <= this.range.max;
    }
}
