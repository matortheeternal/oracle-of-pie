const MIN_CARDS = 15;
const MIN_SETS = 3;

function isGeneral(cards, sets) {
    return cards >= MIN_CARDS && sets >= MIN_SETS;
}

export default class FeatureOccurrences {
    constructor(examples) {
        this.bySet = new Map();
        for (const example of examples) this.addExample(example);
    }

    addExample({ set, features }) {
        for (const [feature, value] of features) {
            if (!value) continue;
            if (!this.bySet.has(feature)) this.bySet.set(feature, new Map());
            const sets = this.bySet.get(feature);
            sets.set(set, (sets.get(set) ?? 0) + 1);
        }
    }

    get features() {
        return [...this.bySet.keys()];
    }

    isGeneral(feature, excludedSet = null) {
        const sets = this.bySet.get(feature) ?? new Map();
        let cards = 0;
        for (const count of sets.values()) cards += count;
        const excluded = sets.get(excludedSet) ?? 0;
        return isGeneral(cards - excluded, sets.size - Number(excluded > 0));
    }
}
